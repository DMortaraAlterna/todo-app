using Todo.Domain.Todos;
using Todo.Infrastructure.Todos;

namespace Todo.Tests;

public sealed class JsonTodoRepositoryTests
{
    [Fact]
    public async Task DataSurvivesRepositoryRestart()
    {
        var directory = Path.Combine(Path.GetTempPath(), "todo-repository-tests-" + Guid.NewGuid().ToString("N"));
        var path = Path.Combine(directory, "todos.json");
        try
        {
            var item = new TodoItem(Guid.NewGuid(), "Saved", "Description", TodoStatus.Todo, DateTimeOffset.UtcNow);
            using (var repository = new JsonTodoRepository(path))
                await repository.CreateAsync(item, default);
            using var reopened = new JsonTodoRepository(path);
            Assert.Equal(item, Assert.Single(await reopened.ListAsync(default)));
        }
        finally
        {
            if (Directory.Exists(directory))
                Directory.Delete(directory, recursive: true);
        }
    }

    [Fact]
    public async Task StructurallyInvalidDataIsNotTreatedAsEmpty()
    {
        var directory = Path.Combine(Path.GetTempPath(), "todo-repository-tests-" + Guid.NewGuid().ToString("N"));
        var path = Path.Combine(directory, "todos.json");
        try
        {
            using var repository = new JsonTodoRepository(path);
            await File.WriteAllTextAsync(path, "[null]");
            await Assert.ThrowsAsync<InvalidDataException>(() => repository.ListAsync(default));
            Assert.Equal("[null]", await File.ReadAllTextAsync(path));
        }
        finally
        {
            if (Directory.Exists(directory))
                Directory.Delete(directory, recursive: true);
        }
    }

    [Fact]
    public async Task FailedReplacementPreservesExistingDataOnWindows()
    {
        if (!OperatingSystem.IsWindows())
            return;

        var directory = Path.Combine(Path.GetTempPath(), "todo-repository-tests-" + Guid.NewGuid().ToString("N"));
        var path = Path.Combine(directory, "todos.json");
        try
        {
            using var repository = new JsonTodoRepository(path);
            var original = new TodoItem(Guid.NewGuid(), "Original", null, TodoStatus.Todo, DateTimeOffset.UtcNow);
            await repository.CreateAsync(original, default);
            var contents = await File.ReadAllTextAsync(path);
            using (var lockedFile = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.Read))
            {
                var second = new TodoItem(Guid.NewGuid(), "Second", null, TodoStatus.Todo, DateTimeOffset.UtcNow);
                await Assert.ThrowsAsync<UnauthorizedAccessException>(() => repository.CreateAsync(second, default));
            }
            Assert.Equal(contents, await File.ReadAllTextAsync(path));
            Assert.Empty(Directory.GetFiles(directory, "*.tmp"));
        }
        finally
        {
            if (Directory.Exists(directory))
                Directory.Delete(directory, recursive: true);
        }
    }
}
