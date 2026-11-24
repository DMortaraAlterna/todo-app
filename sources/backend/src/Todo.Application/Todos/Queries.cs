using MediatR;
using Todo.Domain.Todos;

namespace Todo.Application.Todos;

public sealed record ListTodos(string? Search, string? Status, string? CreatedFrom, string? CreatedBefore, int Page)
    : IRequest<TodoPage>;

public sealed record TodoPage(IReadOnlyList<TodoItem> Items, int Page, int Total);

public sealed class ListTodosHandler(ITodoRepository repository) : IRequestHandler<ListTodos, TodoPage>
{
    public async Task<TodoPage> Handle(ListTodos request, CancellationToken cancellationToken)
    {
        if (request.Page < 1)
            throw TodoValidation.Invalid("page", "Page must be greater than zero.");
        var status = request.Status is null ? (TodoStatus?)null : TodoValidation.ParseStatus(request.Status);
        var from = TodoValidation.ParseDate(request.CreatedFrom, "createdFrom");
        var before = TodoValidation.ParseDate(request.CreatedBefore, "createdBefore");
        if (from is not null && before is not null && from >= before)
            throw TodoValidation.Invalid("createdBefore", "The end must be later than the start.");

        var items = await repository.ListAsync(cancellationToken);
        var filtered = items.Where(item =>
            (string.IsNullOrWhiteSpace(request.Search) ||
             item.Title.Contains(request.Search, StringComparison.OrdinalIgnoreCase) ||
             (item.Description?.Contains(request.Search, StringComparison.OrdinalIgnoreCase) ?? false)) &&
            (status is null || item.Status == status) &&
            (from is null || item.CreationDate >= from) &&
            (before is null || item.CreationDate < before))
            .OrderByDescending(item => item.CreationDate)
            .ThenBy(item => item.Id)
            .ToList();

        var offset = ((long)request.Page - 1) * 10;
        var pageItems = offset >= filtered.Count ? [] : filtered.Skip((int)offset).Take(10).ToArray();
        return new TodoPage(pageItems, request.Page, filtered.Count);
    }
}
