namespace Todo.Domain.Todos;

public enum TodoStatus
{
    Todo,
    Doing,
    Done
}

public sealed record TodoItem(
    Guid Id,
    string Title,
    string? Description,
    TodoStatus Status,
    DateTimeOffset CreationDate);
