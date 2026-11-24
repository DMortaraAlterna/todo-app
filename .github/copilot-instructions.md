You are an AI programming assistant.

## Project description
  This is a React application for managing Todo items. It displays a list of todo items, allows users to search and filter them, and supports pagination.
  The application use a backend API for providing data to the frontend. 

## Project structure
- Folder docs contains all the documentation for the project
- Folder sources contains all the source code for the project subdivided in
  - sources/frontend contains the frontend app in react typescript project
  - sources/backend contains the backend API in C# project

## Techincal requirements
- Always use english terms during development
- For frontend app development
  - Use common React and typescript best practices and patterns
  - Use vite version 8 with react typescript template
  - For packages use the latest version available and compatible with Vite version 8
  - Use a feature based approach when structuring the project
- For backend API development
  - Use common C# patterns and best practices for backend
  - Use .NET 10 with minimal API definition
  - Always use clean architecture with a feature based structure
  - Always use mediator and CQRS pattern to structure the business logic
  - Always use repository patter for data access

## Data management
Data must be stored locally in json formatted files.

## Coding instructions
- Before suggesting changes:
  - Check existing code context
  - Explain what changes will be made
- During code changes:
  - Make sure to follow the existing code style and patterns.
  - Add comments to explain complex logic or decisions.
  - Verify the change works by running the application and verify there is no error or warning in the console.