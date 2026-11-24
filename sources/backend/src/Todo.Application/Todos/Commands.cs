using MediatR;
using Todo.Domain.Todos;

namespace Todo.Application.Todos;

public sealed record CreateTodo(string? Title, string? Description) : IRequest<TodoItem>;

public sealed class CreateTodoHandler(ITodoRepository repository, TimeProvider timeProvider)
    : IRequestHandler<CreateTodo, TodoItem>
{
    public Task<TodoItem> Handle(CreateTodo request, CancellationToken cancellationToken)
    {
        var (title, description) = TodoValidation.ValidateFields(request.Title, request.Description);
        var item = new TodoItem(Guid.NewGuid(), title, description, TodoStatus.Todo, timeProvider.GetUtcNow());
        return repository.CreateAsync(item, cancellationToken);
    }
}

public sealed record UpdateTodo(Guid Id, string? Title, string? Description, string? Status) : IRequest<TodoItem?>;

public sealed class UpdateTodoHandler(ITodoRepository repository) : IRequestHandler<UpdateTodo, TodoItem?>
{
    public Task<TodoItem?> Handle(UpdateTodo request, CancellationToken cancellationToken)
    {
        var (title, description) = TodoValidation.ValidateFields(request.Title, request.Description);
        var status = TodoValidation.ParseStatus(request.Status);
        return repository.UpdateAsync(request.Id, title, description, status, cancellationToken);
    }
}

public sealed record DeleteTodo(Guid Id) : IRequest<bool>;

public sealed class DeleteTodoHandler(ITodoRepository repository) : IRequestHandler<DeleteTodo, bool>
{
    public Task<bool> Handle(DeleteTodo request, CancellationToken cancellationToken) =>
        repository.DeleteAsync(request.Id, cancellationToken);
}
