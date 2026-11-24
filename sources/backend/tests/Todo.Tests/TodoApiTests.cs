using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Todo.Application.Todos;
using Todo.Domain.Todos;

namespace Todo.Tests;

public sealed class TodoApiTests
{
    [Fact]
    public async Task CreateUpdateAndDeletePreserveCreationDate()
    {
        using var factory = new TodoApiFactory();
        using var client = factory.CreateClient();

        var created = await client.PostAsJsonAsync("/api/todos", new { title = "  First task  ", description = "Line 1\nLine 2" });
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var item = await created.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("First task", item.GetProperty("title").GetString());
        Assert.Equal("Todo", item.GetProperty("status").GetString());
        var id = item.GetProperty("id").GetGuid();
        var creationDate = item.GetProperty("creationDate").GetDateTimeOffset();
        Assert.Equal(TimeSpan.Zero, creationDate.Offset);

        var updated = await client.PutAsJsonAsync($"/api/todos/{id}", new { title = "Updated", description = (string?)null, status = "Doing" });
        Assert.Equal(HttpStatusCode.OK, updated.StatusCode);
        var changed = await updated.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Doing", changed.GetProperty("status").GetString());
        Assert.Equal(creationDate, changed.GetProperty("creationDate").GetDateTimeOffset());

        Assert.Equal(HttpStatusCode.NoContent, (await client.DeleteAsync($"/api/todos/{id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.DeleteAsync($"/api/todos/{id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.PutAsJsonAsync($"/api/todos/{id}",
            new { title = "Valid", description = (string?)null, status = "Done" })).StatusCode);
    }

    [Fact]
    public async Task InvalidFieldsAndFiltersReturnBadRequest()
    {
        using var factory = new TodoApiFactory();
        using var client = factory.CreateClient();
        var invalidTitles = new[] { "", "   ", "two\nlines", new string('a', 201) };
        foreach (var title in invalidTitles)
            Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsJsonAsync("/api/todos", new { title })).StatusCode);

        Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsJsonAsync("/api/todos",
            new { title = "Valid", description = new string('a', 2001) })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await client.PutAsJsonAsync($"/api/todos/{Guid.NewGuid()}",
            new { title = "Valid", status = "Unknown" })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await client.GetAsync("/api/todos?status=unknown")).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await client.GetAsync("/api/todos?page=0")).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await client.GetAsync("/api/todos?createdFrom=2026-03-29T00%3A00%3A00")).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await client.GetAsync("/api/todos?createdFrom=2026-03-30T00%3A00%3A00Z&createdBefore=2026-03-29T00%3A00%3A00Z")).StatusCode);
    }

    [Fact]
    public async Task SearchStatusDateAndPaginationAreCombined()
    {
        using var factory = new TodoApiFactory();
        using var client = factory.CreateClient();
        var repository = factory.Services.GetRequiredService<ITodoRepository>();
        var start = DateTimeOffset.Parse("2026-03-28T23:00:00Z");
        for (var i = 0; i < 12; i++)
            await repository.CreateAsync(new TodoItem(Guid.NewGuid(), $"Task {i:D2}", "Matching", TodoStatus.Doing, start.AddMinutes(i)), default);
        await repository.CreateAsync(new TodoItem(Guid.NewGuid(), "Task outside", "Matching", TodoStatus.Doing, start.AddHours(23)), default);
        await repository.CreateAsync(new TodoItem(Guid.NewGuid(), "Task done", "Matching", TodoStatus.Done, start), default);

        var query = "/api/todos?search=matching&status=Doing&createdFrom=2026-03-29T00%3A00%3A00%2B01%3A00&createdBefore=2026-03-30T00%3A00%3A00%2B02%3A00";
        var first = await client.GetFromJsonAsync<JsonElement>(query);
        Assert.Equal(12, first.GetProperty("total").GetInt32());
        Assert.Equal(10, first.GetProperty("items").GetArrayLength());
        Assert.Equal("Task 11", first.GetProperty("items")[0].GetProperty("title").GetString());
        var second = await client.GetFromJsonAsync<JsonElement>(query + "&page=2");
        Assert.Equal(2, second.GetProperty("items").GetArrayLength());
        Assert.Equal("Task 00", second.GetProperty("items")[1].GetProperty("title").GetString());
        var last = await client.GetFromJsonAsync<JsonElement>(query + "&page=2147483647");
        Assert.Equal(0, last.GetProperty("items").GetArrayLength());
        Assert.Equal(12, last.GetProperty("total").GetInt32());
    }

    [Fact]
    public async Task ConcurrentCreatesDoNotLoseItems()
    {
        using var factory = new TodoApiFactory();
        using var client = factory.CreateClient();
        var responses = await Task.WhenAll(Enumerable.Range(0, 20)
            .Select(i => client.PostAsJsonAsync("/api/todos", new { title = $"Task {i}" })));
        Assert.All(responses, response => Assert.Equal(HttpStatusCode.Created, response.StatusCode));
        var result = await client.GetFromJsonAsync<JsonElement>("/api/todos");
        Assert.Equal(20, result.GetProperty("total").GetInt32());
    }

    [Fact]
    public async Task MalformedDataIsReportedAndNotOverwritten()
    {
        using var factory = new TodoApiFactory();
        using var client = factory.CreateClient();
        await File.WriteAllTextAsync(factory.DataPath, "{ broken");
        Assert.Equal(HttpStatusCode.InternalServerError, (await client.GetAsync("/api/todos")).StatusCode);
        Assert.Equal(HttpStatusCode.InternalServerError, (await client.PostAsJsonAsync("/api/todos", new { title = "New" })).StatusCode);
        Assert.Equal("{ broken", await File.ReadAllTextAsync(factory.DataPath));
    }

    private sealed class TodoApiFactory : WebApplicationFactory<Program>
    {
        private readonly string _directory = Path.Combine(Path.GetTempPath(), "todo-tests-" + Guid.NewGuid().ToString("N"));
        public string DataPath => Path.Combine(_directory, "todos.json");

        public TodoApiFactory() => Directory.CreateDirectory(_directory);

        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            builder.ConfigureAppConfiguration((_, config) =>
                config.AddInMemoryCollection(new Dictionary<string, string?> { ["Data:FilePath"] = DataPath }));
        }

        protected override void Dispose(bool disposing)
        {
            base.Dispose(disposing);
            if (disposing && Directory.Exists(_directory))
                Directory.Delete(_directory, recursive: true);
        }
    }
}
