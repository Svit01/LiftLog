# LiftLog

LiftLog is a web application for recording gym workouts and tracking progress over time. Users can compare the maximum weight lifted and total training volume to monitor changes in their performance.

## 1. Features

- Creating, editing and deleting workout entries
- Recording exercises, sets, repetitions and weights
- Adding optional workout notes
- Duplicating individual sets
- Reusing sets from previous workouts
- Reviewing workouts through an interactive calendar
- Tracking maximum weight and training volume through charts
- Displaying weekly training statistics
- Displaying exercise illustrations
- Supporting desktop and mobile devices

## 2. Technologies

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

## 3. Installation and Execution

### Requirements

- Java Development Kit (JDK) 21 or compatible newer version
- Apache Maven
- Git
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

Open the application in a web browser.

[http://localhost:8080](http://localhost:8080)

## 4. Application Structure

### Log

Users can record workouts by entering the date, exercise name,
repetitions and weight. Multiple sets can be added to each entry.

Users can also duplicate individual sets or reuse sets from
a previous training session.

### History

Recorded workouts are displayed in reverse chronological order.
An interactive calendar allows users to select a specific date
and review the exercises recorded on that day.

Individual workout entries can be edited or deleted.

### Progress

Users can select an exercise and switch between maximum weight
and training volume. The application displays the first, latest
and highest recorded result, together with a progress chart.

## 5. Database

The application uses an embedded H2 database. Workout data is
stored locally and remains available after restarting the application.

The database is created automatically during the initial startup.

Database location:

```text
data/liftlog.mv.db
```

## 6. Project Architecture

The backend follows a layered architecture.

| Package | Responsibility |
|---|---|
| model | Data entities and workout sets |
| repository | Database operations |
| dto | Data transfer objects |
| service | Business logic and calculations |
| web | REST API and exception handling |

The frontend communicates with the backend through HTTP requests
using the Fetch API and JSON.

### Frontend Structure

| File | Responsibility |
|---|---|
| app.js | Application navigation and coordination |
| api.js | Communication with the backend |
| workout.js | Workout form and input validation |
| history.js | Workout history and calendar |
| progress.js | Progress statistics and metric selection |
| chart.js | Chart generation |
| exercises.js | Exercise illustrations |
| ui.js | Shared user interface functions |

## 7. Training Calculations

### Maximum Weight

The highest weight recorded for a selected exercise on a particular
training day.

### Training Volume

Training volume is calculated by multiplying the number of repetitions
by the weight for each set and adding the results together.

| Exercise | Sets | Repetitions | Weight | Total Volume |
|---|---:|---:|---:|---:|
| Bench Press | 3 | 8 | 60 kg | 1,440 kg |
| Bench Press | 3 | 10 | 60 kg | 1,800 kg |

### Weekly Statistics

The weekly summary covers Monday to Sunday and includes:

- Number of workout days
- Total number of sets
- Total weight lifted
- Consecutive weeks of training

## 8. Testing

The application contains 26 automated tests covering workout
management, input validation, progress calculations, weekly
statistics and API functionality.

| Test Class | Tests |
|---|---:|
| WorkoutServiceTest | 13 |
| WorkoutApiIntegrationTest | 12 |
| DemoDataLoaderTest | 1 |
| **Total** | **26** |

Execute the automated tests using the following command.

```bash
mvn clean test
```

Integration tests use a separate in-memory database.

## 9. Demo Data

An optional demo profile provides six weeks of example workout data.
The data is generated only when the database is empty.

```bash
mvn spring-boot:run -Dspring-boot.run.profiles=demo
```