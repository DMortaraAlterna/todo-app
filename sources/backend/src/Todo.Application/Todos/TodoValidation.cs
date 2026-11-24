using System.Globalization;
using Todo.Domain.Todos;

namespace Todo.Application.Todos;

public sealed class TodoValidationException(Dictionary<string, string[]> errors) : Exception("The request is invalid.")
{
    public Dictionary<string, string[]> Errors { get; } = errors;
}

internal static class TodoValidation
{
    public static (string Title, string? Description) ValidateFields(string? title, string? description)
    {
        var errors = new Dictionary<string, string[]>();
        var trimmedTitle = title?.Trim();
        if (string.IsNullOrWhiteSpace(trimmedTitle))
            errors["title"] = ["Title is required."];
        else if (trimmedTitle.Length > 200)
            errors["title"] = ["Title must not exceed 200 characters."];
        else if (trimmedTitle.Contains('\r') || trimmedTitle.Contains('\n'))
            errors["title"] = ["Title must be a single line."];

        if (description?.Length > 2000)
            errors["description"] = ["Description must not exceed 2000 characters."];

        if (errors.Count != 0)
            throw new TodoValidationException(errors);

        return (trimmedTitle!, description);
    }

    public static TodoStatus ParseStatus(string? value)
    {
        return value switch
        {
            "Todo" => TodoStatus.Todo,
            "Doing" => TodoStatus.Doing,
            "Done" => TodoStatus.Done,
            _ => throw Invalid("status", "Status must be Todo, Doing, or Done.")
        };
    }

    public static DateTimeOffset? ParseDate(string? value, string field)
    {
        if (value is null)
            return null;

        // An explicit offset is required so server-local time never changes filter semantics.
        var hasOffset = value.EndsWith('Z') || value.EndsWith('z') ||
            (value.Length >= 6 && (value[^6] == '+' || value[^6] == '-') && value[^3] == ':');
        if (!value.Contains('T') || !hasOffset ||
            !DateTimeOffset.TryParse(value, CultureInfo.InvariantCulture, DateTimeStyles.None, out var result))
            throw Invalid(field, "Use an ISO 8601 timestamp with an explicit UTC offset.");

        return result.ToUniversalTime();
    }

    public static TodoValidationException Invalid(string field, string message) =>
        new(new Dictionary<string, string[]> { [field] = [message] });
}
