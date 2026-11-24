using Todo.Domain.Todos;

namespace Todo.Application.Todos;

public interface ITodoRepository
{
    Task<IReadOnlyList<TodoItem>> ListAsync(CancellationToken cancellationToken);
    Task<TodoItem> CreateAsync(TodoItem item, CancellationToken cancellationToken);
    Task<TodoItem?> UpdateAsync(Guid id, string title, string? description, TodoStatus status, CancellationToken cancellationToken);
    Task<bool> DeleteAsync(Guid id, CancellationToken cancellationToken);
}
