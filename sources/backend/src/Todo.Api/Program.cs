using System.Text.Json.Serialization;
using MediatR;
using Todo.Application.Todos;
using Todo.Infrastructure.Todos;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddProblemDetails();
builder.Services.AddMediatR(config => config.RegisterServicesFromAssemblyContaining<CreateTodo>());
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddSingleton<ITodoRepository>(_ =>
{
    var filePath = builder.Configuration["Data:FilePath"] ?? "data/todos.json";
    return new JsonTodoRepository(Path.GetFullPath(filePath, builder.Environment.ContentRootPath));
});
builder.Services.ConfigureHttpJsonOptions(options =>
    options.SerializerOptions.Converters.Add(new JsonStringEnumConverter(allowIntegerValues: false)));
builder.Services.AddCors(options => options.AddDefaultPolicy(policy =>
    policy.WithOrigins("http://localhost:5173", "http://127.0.0.1:5173")
        .AllowAnyHeader().AllowAnyMethod()));

var app = builder.Build();
app.UseExceptionHandler();
app.UseCors();

var todos = app.MapGroup("/api/todos").AddEndpointFilter(async (context, next) =>
{
    try
    {
        return await next(context);
    }
    catch (TodoValidationException exception)
    {
        return Results.ValidationProblem(exception.Errors);
    }
});

todos.MapGet("/", async (string? search, string? status, string? createdFrom, string? createdBefore,
    int? page, ISender sender, CancellationToken cancellationToken) =>
    Results.Ok(await sender.Send(new ListTodos(search, status, createdFrom, createdBefore, page ?? 1), cancellationToken)));

todos.MapPost("/", async (CreateTodoRequest request, ISender sender, CancellationToken cancellationToken) =>
{
    var item = await sender.Send(new CreateTodo(request.Title, request.Description), cancellationToken);
    return Results.Json(item, statusCode: StatusCodes.Status201Created);
});

todos.MapPut("/{id:guid}", async (Guid id, UpdateTodoRequest request, ISender sender, CancellationToken cancellationToken) =>
{
    var item = await sender.Send(new UpdateTodo(id, request.Title, request.Description, request.Status), cancellationToken);
    return item is null ? Results.NotFound() : Results.Ok(item);
});

todos.MapDelete("/{id:guid}", async (Guid id, ISender sender, CancellationToken cancellationToken) =>
    await sender.Send(new DeleteTodo(id), cancellationToken) ? Results.NoContent() : Results.NotFound());

app.Run();

public sealed record CreateTodoRequest(string? Title, string? Description);
public sealed record UpdateTodoRequest(string? Title, string? Description, string? Status);
public partial class Program;
