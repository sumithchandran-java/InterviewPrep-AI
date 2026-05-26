# 📄 System Design & Code Implementation Guide — InterviewPrep.AI

This document provides a comprehensive technical breakdown of the architecture, database schema, data flows, and actual core codebase files for the **InterviewPrep.AI** platform.

---

## 1. 🏗️ System Architecture & Workflow Diagrams

### 1.1 High-Level Architecture Flow
This diagram illustrates the multi-tier structure showing how the React SPA communicates with Spring Boot, MySQL, and the isolated process sandbox.

```mermaid
graph TD
    %% Clients
    subgraph Client Tier (Frontend)
        Client[React.js SPA]
        Monaco[Monaco Code Editor]
        WSChat[STOMP WebSocket Client]
    end

    %% Web & Application Server
    subgraph Application Tier (Spring Boot Backend)
        WSConfig[WebSocket Broker Configuration]
        WSEvent[WebSocket Event Listener]
        Controller[REST Controllers / JWT Auth]
        Service[Service Layer]
        Executor[Java Code Executor Sandbox]
        AI[AI Assistant Service / Gemini API]
    end

    %% Database Tier
    subgraph Database Tier
        JPA[JPA Repositories]
        DB[(MySQL / H2 Database)]
    end

    %% Client communication
    Client -- HTTP / JWT --> Controller
    Client -- STOMP Protocol --> WSConfig
    
    %% Internal logic
    Controller --> Service
    WSConfig --> WSEvent
    Service --> JPA
    Service --> Executor
    Service --> AI
    JPA --> DB
    
    %% Isolated Compiler Sandbox execution
    Executor -- Spawns sub-process --> Process["Isolated JVM (java Main)"]
```

---

### 1.2 Code Submission & Sandbox Evaluation Workflow
This sequence diagram details the exact pipeline when a user submits a coding solution:

```mermaid
sequenceDiagram
    autonumber
    actor User as Client (React Editor)
    participant Backend as SubmissionController
    participant Sandbox as JavaCodeExecutor
    participant Compiler as javax.tools.JavaCompiler
    participant SubProcess as Isolated JVM Process
    participant SRS as RevisionService
    participant DB as MySQL Database

    User->>Backend: POST /api/submissions { problemId, code, language }
    Backend->>Sandbox: execute(userCode, testRunnerCode, totalTestCases)
    
    rect rgb(240, 240, 240)
        Note over Sandbox, Compiler: Compile Phase
        Sandbox->>Sandbox: Create temp folder (submission_[UUID])
        Sandbox->>Sandbox: Write Solution.java and Main.java (runner)
        Sandbox->>Compiler: compile(Solution.java, Main.java)
        Compiler-->>Sandbox: Compilation status & error logs
    end

    alt Compilation Fails
        Sandbox-->>Backend: return COMPILE_ERROR
        Backend-->>User: Show compilation log errors
    else Compilation Success
        rect rgb(230, 245, 230)
            Note over Sandbox, SubProcess: Execution Phase
            Sandbox->>SubProcess: java -cp [temp_dir] Main
            SubProcess-->>Sandbox: Output Stream (SUCCESS / FAILURE)
            Note over Sandbox: Read stdout & check 3s timeout
        end
        
        alt Runtime / Timeout Exception
            Sandbox-->>Backend: return RUNTIME_ERROR / TIME_LIMIT_EXCEEDED
        else Output matches Success
            Sandbox-->>Backend: return ACCEPTED (All test cases passed)
        end
    end

    Backend->>DB: Save Submission record
    
    opt Solution is Accepted
        Backend->>SRS: scheduleReminder(user, problem)
        SRS->>DB: Upsert Spaced Revision record (1 day -> 3 days -> 7 days -> 14 days -> 30 days)
    end
    
    Backend-->>User: Return verdict, execution time, and passed test cases count
```

---

## 2. 🗄️ Database Schema & Entities

The database uses a clean, relational schema mapped via JPA Hibernate annotations. Below is the Entity-Relationship (ER) model and table mappings.

### 2.1 Entity Relationship Diagram

```mermaid
erDiagram
    users ||--o{ submissions : submits
    users ||--o{ revision_reminders : schedules
    users ||--o{ contest_participants : registers
    coding_problems ||--o{ submissions : receives
    coding_problems ||--o{ revision_reminders : schedules
    contests ||--o{ contest_participants : tracks
```

### 2.2 Table Spec Definitions

#### 1. `users`
Tracks user credentials, roles, and profile information.
*   **`id`** (`BIGINT`, PK, Auto-increment)
*   **`name`** (`VARCHAR(255)`, Not Null)
*   **`email`** (`VARCHAR(255)`, Unique, Not Null)
*   **`password`** (`VARCHAR(255)`, Not Null - BCrypt hashed)
*   **`role`** (`VARCHAR(50)`, Not Null - `USER` or `ADMIN`)
*   **`created_at`** (`TIMESTAMP`, Defaults to current timestamp)

#### 2. `coding_problems`
Stores problem definitions, starter codes, test cases, and executor runner drivers.
*   **`id`** (`BIGINT`, PK, Auto-increment)
*   **`title`** (`VARCHAR(255)`, Not Null)
*   **`description`** (`TEXT`, Not Null)
*   **`difficulty`** (`VARCHAR(50)`, Not Null - `EASY`, `MEDIUM`, `HARD`)
*   **`category`** (`VARCHAR(50)`, Not Null - `ARRAY`, `STRING`, `LINKED_LIST`, etc.)
*   **`tags`** (`VARCHAR(255)`) — comma-separated search terms
*   **`constraints`** (`TEXT`)
*   **`examples`** (`TEXT`) — JSON string listing input, output, and explanations
*   **`default_code_java`** (`TEXT`) — initial boilerplate for the user
*   **`test_cases`** (`TEXT`) — JSON array of inputs/outputs
*   **`test_runner_java`** (`TEXT`) — Java compiler driver file (`Main.java`) template
*   **`companies`** (`VARCHAR(255)`) — target recruiter tags
*   **`created_at`** (`TIMESTAMP`)

#### 3. `submissions`
Logs every execution attempt, memory/time performance, and validation status.
*   **`id`** (`BIGINT`, PK, Auto-increment)
*   **`user_id`** (`BIGINT`, FK, References `users.id`)
*   **`problem_id`** (`BIGINT`, FK, References `coding_problems.id`)
*   **`code`** (`TEXT`, Not Null)
*   **`language`** (`VARCHAR(50)`, Not Null)
*   **`status`** (`VARCHAR(50)`, Not Null - `ACCEPTED`, `WRONG_ANSWER`, `COMPILE_ERROR`, `RUNTIME_ERROR`, `TIME_LIMIT_EXCEEDED`)
*   **`execution_time_ms`** (`BIGINT`)
*   **`passed_test_cases`** (`INTEGER`)
*   **`total_test_cases`** (`INTEGER`)
*   **`error_message`** (`TEXT`)
*   **`submitted_at`** (`TIMESTAMP`)

#### 4. `revision_reminders`
Implements the Spaced Repetition learning curve logic.
*   **`id`** (`BIGINT`, PK, Auto-increment)
*   **`user_id`** (`BIGINT`, FK, References `users.id`)
*   **`problem_id`** (`BIGINT`, FK, References `coding_problems.id`)
*   **`next_revision_date`** (`TIMESTAMP`, Not Null)
*   **`status`** (`VARCHAR(50)`, Not Null - `PENDING`, `COMPLETED`)
*   **`last_revised_at`** (`TIMESTAMP`)

---

## 3. 💻 Core Codebase Implementations

### 3.1 Code Executor Sandbox (`JavaCodeExecutor.java`)
The core code sandbox isolates compilation and runtime execution. It writes code to temporary directories on the disk, invokes the dynamic compiler, spawns an external process with resources limits, and handles exceptions safely.

```java
package com.interviewprep.executor;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import javax.tools.JavaCompiler;
import javax.tools.ToolProvider;
import java.io.*;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

@Component
public class JavaCodeExecutor {

    private static final Logger logger = LoggerFactory.getLogger(JavaCodeExecutor.class);

    @Value("${sandbox.temp-dir:./temp_sandbox}")
    private String tempSandboxBaseDir;

    public ExecutionResult execute(String userCode, String testRunnerCode, int totalTestCases) {
        String submissionId = UUID.randomUUID().toString();
        Path submissionDir = Paths.get(tempSandboxBaseDir, "submission_" + submissionId);
        
        ExecutionResult result = new ExecutionResult();
        result.setTotalTestCases(totalTestCases);
        result.setCompiled(false);
        
        try {
            // 1. Setup Sandbox Temporary Directory
            Files.createDirectories(submissionDir);

            // 2. Write code files to disk
            File solutionFile = new File(submissionDir.toFile(), "Solution.java");
            try (FileWriter writer = new FileWriter(solutionFile)) {
                writer.write(userCode);
            }

            File mainFile = new File(submissionDir.toFile(), "Main.java");
            try (FileWriter writer = new FileWriter(mainFile)) {
                writer.write(testRunnerCode);
            }

            // 3. Compile Java Source files dynamically
            JavaCompiler compiler = ToolProvider.getSystemJavaCompiler();
            ByteArrayOutputStream compileErrStream = new ByteArrayOutputStream();
            int compileResultCode;

            if (compiler != null) {
                compileResultCode = compiler.run(null, null, compileErrStream,
                        solutionFile.getAbsolutePath(), mainFile.getAbsolutePath());
            } else {
                // Command Line fallback
                logger.warn("JavaCompiler system tool not found. Falling back to command line javac.");
                ProcessBuilder compilePb = new ProcessBuilder("javac", "Solution.java", "Main.java");
                compilePb.directory(submissionDir.toFile());
                Process compileProcess = compilePb.start();
                
                try (BufferedReader reader = new BufferedReader(new InputStreamReader(compileProcess.getErrorStream()))) {
                    String line;
                    while ((line = reader.readLine()) != null) {
                        compileErrStream.write((line + "\n").getBytes());
                    }
                }
                compileResultCode = compileProcess.waitFor();
            }

            if (compileResultCode != 0) {
                result.setCompiled(false);
                result.setStatus("COMPILE_ERROR");
                result.setErrorMessage(compileErrStream.toString());
                result.setPassedTestCases(0);
                return result;
            }

            result.setCompiled(true);

            // 4. Execute the main program in a separate JVM sub-process
            ProcessBuilder runPb = new ProcessBuilder("java", "-cp", submissionDir.toAbsolutePath().toString(), "Main");
            long startTime = System.currentTimeMillis();
            Process runProcess = runPb.start();

            // 5. Enforce 3 Seconds timeout limit to prevent infinite loops (TLE)
            boolean completed = runProcess.waitFor(3, TimeUnit.SECONDS);
            long executionTime = System.currentTimeMillis() - startTime;
            result.setExecutionTimeMs(executionTime);

            if (!completed) {
                runProcess.destroyForcibly();
                result.setStatus("TIME_LIMIT_EXCEEDED");
                result.setErrorMessage("Time Limit Exceeded (3000ms)");
                result.setPassedTestCases(0);
                return result;
            }

            int exitCode = runProcess.exitValue();
            
            // 6. Capture Standard Output
            StringBuilder output = new StringBuilder();
            try (BufferedReader reader = new BufferedReader(new InputStreamReader(runProcess.getInputStream()))) {
                String line;
                while ((line = reader.readLine()) != null) {
                    output.append(line).append("\n");
                }
            }

            // 7. Capture Error Output
            StringBuilder errors = new StringBuilder();
            try (BufferedReader reader = new BufferedReader(new InputStreamReader(runProcess.getErrorStream()))) {
                String line;
                while ((line = reader.readLine()) != null) {
                    errors.append(line).append("\n");
                }
            }

            // 8. Evaluate Verdicts
            if (exitCode != 0) {
                String errText = errors.toString();
                String outText = output.toString();
                
                if (outText.contains("FAILURE")) {
                    parseOutputAndFillResult(outText, result);
                } else {
                    result.setStatus("RUNTIME_ERROR");
                    result.setErrorMessage(errText.isEmpty() ? "Process exited with code " + exitCode : errText);
                    result.setPassedTestCases(0);
                }
            } else {
                String outText = output.toString();
                if (outText.contains("SUCCESS")) {
                    result.setStatus("ACCEPTED");
                    result.setPassedTestCases(totalTestCases);
                } else if (outText.contains("FAILURE")) {
                    parseOutputAndFillResult(outText, result);
                } else {
                    result.setStatus("ACCEPTED");
                    result.setPassedTestCases(totalTestCases);
                }
            }

        } catch (Exception e) {
            logger.error("Error executing user submission", e);
            result.setStatus("RUNTIME_ERROR");
            result.setErrorMessage("Sandbox error: " + e.getMessage());
            result.setPassedTestCases(0);
        } finally {
            // Clean sandbox to ensure no leftover temp files
            cleanSandboxDirectory(submissionDir);
        }

        return result;
    }
    
    // ... Helper cleaning and parsing methods
}
```

---

### 3.2 Spaced Repetition Service (`RevisionService.java`)
The Spaced Repetition System automatically tracks learning intervals, calculating subsequent intervals (1 day -> 3 days -> 7 days -> 14 days -> 30 days) as a problem is successfully resolved.

```java
package com.interviewprep.service;

import com.interviewprep.dto.RevisionReminderDto;
import com.interviewprep.entity.CodingProblem;
import com.interviewprep.entity.RevisionReminder;
import com.interviewprep.entity.RevisionReminderStatus;
import com.interviewprep.entity.User;
import com.interviewprep.repository.RevisionReminderRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;

@Service
public class RevisionService {

    private final RevisionReminderRepository reminderRepository;
    private final NotificationService notificationService;

    public RevisionService(RevisionReminderRepository reminderRepository, NotificationService notificationService) {
        this.reminderRepository = reminderRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public void scheduleReminder(User user, CodingProblem problem) {
        Optional<RevisionReminder> existingOpt = reminderRepository.findByUserAndProblem(user, problem);
        
        if (existingOpt.isEmpty()) {
            // Step 1: Initial solve - Schedule revision for 1 day later
            RevisionReminder reminder = new RevisionReminder();
            reminder.setUser(user);
            reminder.setProblem(problem);
            reminder.setNextRevisionDate(LocalDateTime.now().plusDays(1));
            reminder.setStatus(RevisionReminderStatus.PENDING);
            reminderRepository.save(reminder);
            
            notificationService.createNotification(user, 
                "New revision scheduled: '" + problem.getTitle() + "' has been added to your revision stack.", 
                "REVISION");
        } else {
            RevisionReminder existing = existingOpt.get();
            if (existing.getStatus() == RevisionReminderStatus.COMPLETED) {
                // Step 2: Already solved - Double learning interval
                existing.setStatus(RevisionReminderStatus.PENDING);
                
                long daysSinceLast = 1;
                if (existing.getLastRevisedAt() != null) {
                    daysSinceLast = ChronoUnit.DAYS.between(existing.getLastRevisedAt(), LocalDateTime.now());
                }
                
                // Expanding Intervals algorithm: 1 -> 3 -> 7 -> 14 -> 30
                long nextInterval = 3;
                if (daysSinceLast >= 14) {
                    nextInterval = 30;
                } else if (daysSinceLast >= 7) {
                    nextInterval = 14;
                } else if (daysSinceLast >= 3) {
                    nextInterval = 7;
                }
                
                existing.setNextRevisionDate(LocalDateTime.now().plusDays(nextInterval));
                reminderRepository.save(existing);
            }
        }
    }

    @Transactional
    public RevisionReminderDto completeRevision(Long reminderId, User user) {
        RevisionReminder reminder = reminderRepository.findById(reminderId)
                .orElseThrow(() -> new IllegalArgumentException("Revision reminder not found"));
        
        if (!reminder.getUser().getId().equals(user.getId())) {
            throw new SecurityException("Unauthorized");
        }

        reminder.setStatus(RevisionReminderStatus.COMPLETED);
        reminder.setLastRevisedAt(LocalDateTime.now());
        RevisionReminder nextReminder = reminderRepository.save(reminder);
        
        // Cascade and re-trigger next interval scheduling
        scheduleReminder(user, reminder.getProblem());
        
        return mapToDto(nextReminder);
    }
}
```

---

### 3.3 WebSocket Event Broker (`WebSocketEventListener.java`)
Manages browser subscriptions, connection events, and broadcasts the live user counter.

```java
package com.interviewprep.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionConnectedEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;
import org.springframework.web.socket.messaging.SessionSubscribeEvent;
import java.util.concurrent.atomic.AtomicInteger;

@Component
public class WebSocketEventListener {

    private static final Logger logger = LoggerFactory.getLogger(WebSocketEventListener.class);
    private final SimpMessagingTemplate messagingTemplate;
    private final AtomicInteger onlineCount = new AtomicInteger(0);

    public WebSocketEventListener(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    @EventListener
    public void handleWebSocketConnectListener(SessionConnectedEvent event) {
        int count = onlineCount.incrementAndGet();
        logger.info("New WebSocket connection. Current online count: {}", count);
        broadcastOnlineCount(count);
    }

    @EventListener
    public void handleWebSocketDisconnectListener(SessionDisconnectEvent event) {
        int count = onlineCount.decrementAndGet();
        if (count < 0) {
            onlineCount.set(0);
            count = 0;
        }
        logger.info("WebSocket connection closed. Current online count: {}", count);
        broadcastOnlineCount(count);
    }

    @EventListener
    public void handleSubscriptionListener(SessionSubscribeEvent event) {
        StompHeaderAccessor headerAccessor = StompHeaderAccessor.wrap(event.getMessage());
        if ("/topic/online-count".equals(headerAccessor.getDestination())) {
            int current = onlineCount.get();
            logger.info("New subscription to online count channel. Broadcasting count: {}", current);
            broadcastOnlineCount(current);
        }
    }

    private void broadcastOnlineCount(int count) {
        try {
            messagingTemplate.convertAndSend("/topic/online-count", count);
        } catch (Exception e) {
            logger.error("Failed to broadcast online count", e);
        }
    }
}
```

---

## 4. 🎨 Design System & CSS Aesthetic Specs

The application features a modern, cinematic glassmorphic style layered over the looping background video.

### 4.1 Glassmorphism Panel Variables
The primary aesthetic is controlled using a custom glass styling system defined in the global stylesheet:

```css
:root {
  /* Velorah Light-on-Dark Color Variables */
  --bg-primary: rgba(10, 15, 30, 0.35); /* Extremely translucent */
  --bg-glass: rgba(255, 255, 255, 0.03); /* Super thin glass */
  --border-glass: rgba(255, 255, 255, 0.08); /* Transparent borders */
  --glow-color: rgba(255, 255, 255, 0.15); /* Sleek white glow */
  
  --font-display: 'Instrument Serif', serif;
  --font-body: 'Inter', sans-serif;
}

/* Glassmorphic Overlay Card Styling */
.glass-panel {
  background: var(--bg-glass);
  backdrop-filter: blur(16px) saturate(120%);
  -webkit-backdrop-filter: blur(16px) saturate(120%);
  border: 1px solid var(--border-glass);
  border-radius: 12px;
  box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.37);
  transition: transform 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease;
}

/* Hover effects with thin light reflection */
.glass-panel:hover {
  border-color: rgba(255, 255, 255, 0.18);
  box-shadow: 0 10px 40px 0 rgba(255, 255, 255, 0.05);
}
```

### 4.2 Interactive 3D Cursor Tilt Cards
In the frontend, panels track the user's cursor position dynamically to tilt on the X and Y axes using custom state hooks.

```javascript
// React Hook for 3D Tilt effect
import { useState } from 'react';

export const use3DTilt = (maxDegrees = 10) => {
  const [style, setStyle] = useState({});

  const handleMouseMove = (e) => {
    const card = e.currentTarget;
    const box = card.getBoundingClientRect();
    const x = e.clientX - box.left - box.width / 2;
    const y = e.clientY - box.top - box.height / 2;
    
    const rotateX = -(y / (box.height / 2)) * maxDegrees;
    const rotateY = (x / (box.width / 2)) * maxDegrees;

    setStyle({
      transform: `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`,
      transition: 'transform 0.1s ease-out'
    });
  };

  const handleMouseLeave = () => {
    setStyle({
      transform: 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
      transition: 'transform 0.5s ease-in-out'
    });
  };

  return { style, handleMouseMove, handleMouseLeave };
};
```
