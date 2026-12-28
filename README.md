# LiftLog

## 1. Project Overview

LiftLog is a web application developed for recording gym workouts
and monitoring training progress. The application allows users to
record exercises, sets, repetitions and weights, as well as review
previous training sessions.

The aim of the project is to provide a simple and accessible solution
for tracking individual training performance over time.

The project was developed as part of the Java and Web Development
course at IU International University of Applied Sciences.

## 2. Functionalities

- Creating, editing and deleting workout entries
- Recording exercises, sets, repetitions and weights
- Adding optional workout notes
- Accessing previous workout sessions
- Tracking exercise progress through charts
- Displaying weekly training statistics
- Displaying exercise illustrations
- Supporting desktop and mobile devices

## 3. Technologies

| Technology | Purpose |
|---|---|
| Java 21 | Backend development |
| Spring Boot 3.5.16 | Application framework |
| Spring Data JPA | Database access |
| H2 | Database storage |
| Maven | Project and dependency management |
| HTML | Website structure |
| CSS | Styling and responsive design |
| JavaScript | Frontend functionality |
| JUnit 5 | Automated testing |

## 4. Installation and Execution

### Requirements

- Java Development Kit (JDK) 21 or compatible newer version
- Apache Maven
- Web browser

### Installation

Clone the GitHub repository.

```bash
git clone https://github.com/Svit01/LiftLog.git
```

Navigate to the project directory.

```bash
cd LiftLog
```

Start the application.

```bash
mvn spring-boot:run
```

Access the application through the following address.

http://localhost:8080

## 5. Application Structure

The application consists of three main sections.

### Log

Users can record workouts by entering the date, exercise name,
repetitions and weight. Multiple sets can be added to each entry.
Previously recorded sets can also be reused.

### History

Recorded workouts are displayed in reverse chronological order.
Users can review, edit and delete individual entries.

### Progress

Users can select an exercise and review its development over time.
The application displays the initial, latest and highest recorded
weight, together with a progress chart.

## 6. Database

The application uses an embedded H2 database. Workout data is stored
locally and remains available after restarting the application.

The database is created automatically during the initial startup.

Database location:

```text
data/liftlog.mv.db
```

## 7. Project Architecture

The backend follows a layered architecture.

| Package | Responsibility |
|---|---|
| model | Data entities |
| repository | Database operations |
| dto | Data transfer objects |
| service | Business logic and calculations |
| web | REST API and exception handling |

The frontend communicates with the backend through HTTP requests
using the Fetch API and JSON.

## 8. Testing

The application contains 26 automated tests covering workout
management, input validation, progress calculations, weekly
statistics and API functionality.

| Test Class | Tests |
|---|---:|
| WorkoutServiceTest | 13 |
| WorkoutApiIntegrationTest | 12 |
| DemoDataLoaderTest | 1 |
| Total | 26 |

Execute the automated tests using the following command.

```bash
mvn clean test
```

Testing is performed using a separate in-memory database.

## 9. Demo Data

An optional demo profile provides six weeks of example workout data.
The data is generated only when the database is empty.

```bash
mvn spring-boot:run -Dspring-boot.run.profiles=demo
```

## 10. Image Credits

Exercise illustrations were obtained from Wikimedia Commons.

| Author | Licence |
|---|---|
| Everkinetic | CC BY-SA 3.0 |
| Pk0001 | CC BY-SA 4.0 |
| Font Awesome | CC BY 4.0 |

Individual sources and licence information are documented in
[Image Credits](src/main/resources/static/img/exercises/credits.html).