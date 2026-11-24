using System.Text.Json;
using System.Text.Json.Serialization;
using Todo.Application.Todos;
using Todo.Domain.Todos;

namespace Todo.Infrastructure.Todos;

public sealed class JsonTodoRepository : ITodoRepository, IDisposable
{
    private readonly string _filePath;
    private readonly SemaphoreSlim _gate = new(1, 1);
    private readonly JsonSerializerOptions _jsonOptions = new(JsonSerializerDefaults.Web)
    {
        WriteIndented = true,
        RespectRequiredConstructorParameters = true,
        Converters = { new JsonStringEnumConverter(allowIntegerValues: false) }
    };

    public JsonTodoRepository(string filePath)
    {
        _filePath = Path.GetFullPath(filePath);
        Directory.CreateDirectory(Path.GetDirectoryName(_filePath)!);
    }

    public async Task<IReadOnlyList<TodoItem>> ListAsync(CancellationToken cancellationToken)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            return await ReadAsync(cancellationToken);
        }
        finally
        {
            _gate.Release();
        }
    }

    public async Task<TodoItem> CreateAsync(TodoItem item, CancellationToken cancellationToken)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            var items = await ReadAsync(cancellationToken);
            items.Add(item);
            await WriteAsync(items, cancellationToken);
            return item;
        }
        finally
        {
            _gate.Release();
        }
    }

    public async Task<TodoItem?> UpdateAsync(Guid id, string title, string? description, TodoStatus status, CancellationToken cancellationToken)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            var items = await ReadAsync(cancellationToken);
            var index = items.FindIndex(item => item.Id == id);
            if (index < 0)
                return null;

            var updated = items[index] with { Title = title, Description = description, Status = status };
            items[index] = updated;
            await WriteAsync(items, cancellationToken);
            return updated;
        }
        finally
        {
            _gate.Release();
        }
    }

    public async Task<bool> DeleteAsync(Guid id, CancellationToken cancellationToken)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            var items = await ReadAsync(cancellationToken);
            var index = items.FindIndex(item => item.Id == id);
            if (index < 0)
                return false;

            items.RemoveAt(index);
            await WriteAsync(items, cancellationToken);
            return true;
        }
        finally
        {
            _gate.Release();
        }
    }

    private async Task<List<TodoItem>> ReadAsync(CancellationToken cancellationToken)
    {
        FileStream stream;
        try
        {
            stream = new FileStream(_filePath, FileMode.Open, FileAccess.Read, FileShare.Read, 4096, useAsync: true);
        }
        catch (FileNotFoundException)
        {
            return [];
        }

        await using (stream)
        {
            var items = await JsonSerializer.DeserializeAsync<List<TodoItem?>>(stream, _jsonOptions, cancellationToken);
            if (items is null || items.Any(item => item is null || item.Id == Guid.Empty ||
                string.IsNullOrWhiteSpace(item.Title) || item.Title != item.Title.Trim() ||
                item.Title.Length > 200 || item.Title.Contains('\r') || item.Title.Contains('\n') ||
                item.Description?.Length > 2000 || !Enum.IsDefined(item.Status) ||
                item.CreationDate == default || item.CreationDate.Offset != TimeSpan.Zero) ||
                items.Select(item => item!.Id).Distinct().Count() != items.Count)
            {
                throw new InvalidDataException("The todo data file contains invalid items.");
            }

            return items.Select(item => item!).ToList();
        }
    }

    private async Task WriteAsync(List<TodoItem> items, CancellationToken cancellationToken)
    {
        var temporaryPath = _filePath + "." + Guid.NewGuid().ToString("N") + ".tmp";
        try
        {
            await using (var stream = new FileStream(temporaryPath, FileMode.CreateNew, FileAccess.Write, FileShare.None, 4096, useAsync: true))
            {
                await JsonSerializer.SerializeAsync(stream, items, _jsonOptions, cancellationToken);
                await stream.FlushAsync(cancellationToken);
                stream.Flush(flushToDisk: true);
            }

            cancellationToken.ThrowIfCancellationRequested();
            File.Move(temporaryPath, _filePath, overwrite: true);
        }
        finally
        {
            File.Delete(temporaryPath);
        }
    }

    public void Dispose() => _gate.Dispose();
}
