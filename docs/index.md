
# Library Manager

## Presentation

Library Manager is a web application designed to simplify and centralise the daily tasks involved in managing a library.

The application provides two types of interfaces, adapted to the needs of library administrators and library users.

Its main objectives are to facilitate the management of library resources, simplify the borrowing and returning process, and provide users with an easy way to search for and borrow resources.

## Main features

### Library administrators

The administrator interface provides tools to manage the library:

- **User management:** create, consult, update and delete user accounts.
- **Catalogue management:** add, modify and remove library resources.
- **Copy management:** manage physical copies of resources, their availability and their location.
- **Loan management:** consult all loans and filter them according to their status.
- **Returns:** register returned resources and automatically calculate late-return fines.

### Library users

The user interface provides the following features:

- **Catalogue search:** search for books and magazines using simple or advanced search criteria.
- **Borrowing:** request a loan for an available resource, subject to the required deposit.
- **Loan history:** consult current, overdue and returned loans.
- **Fine tracking:** view outstanding fines and the deposit balance.
- **Profile management:** consult and update personal information.

## Application architecture

Library Manager follows a client-server architecture composed of three main components.

### Frontend

The frontend is developed with Angular and provides the graphical interface used by administrators and library users.

It communicates with the backend through HTTP requests to the REST API.

### Backend

The backend is developed with Java and Spring Boot.

It handles:
- Authentication and access control.
- Application business logic.
- User and resource management.
- Loan and return processing.
- Communication with the database.

### Database

The application uses MySQL to store information about users, resources, physical copies and loans.

## Technologies

| Component | Technologies |
| --- | --- |
| Frontend | Angular, TypeScript |
| UI and styling | Bootstrap, Bootstrap Icons |
| Backend | Java 17, Spring Boot |
| Security | Spring Security, JWT |
| Data access | Spring Data JPA, Hibernate |
| Database | MySQL |
| API | REST, OpenAPI / Swagger |
| Frontend build | npm, Angular CLI |
| Backend build | Maven |
| Testing | Vitest, JUnit, Mockito, Playwright |
| Containerisation | Docker, Docker Compose |

## Getting started

The application can be started locally using Docker Compose.

Follow the [Quick Start Guide](quick-start.md) to prepare the environment and launch the application.

## User guides

Detailed instructions are available for both types of users:

- [Library users](user-guide/library-users.md)
- [Library administrators](user-guide/librarians.md)
