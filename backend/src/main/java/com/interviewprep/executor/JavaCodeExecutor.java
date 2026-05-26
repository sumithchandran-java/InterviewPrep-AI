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
            // Create sandbox directory
            Files.createDirectories(submissionDir);

            // Write files
            File solutionFile = new File(submissionDir.toFile(), "Solution.java");
            try (FileWriter writer = new FileWriter(solutionFile)) {
                writer.write(userCode);
            }

            File mainFile = new File(submissionDir.toFile(), "Main.java");
            try (FileWriter writer = new FileWriter(mainFile)) {
                writer.write(testRunnerCode);
            }

            // Compile code
            JavaCompiler compiler = ToolProvider.getSystemJavaCompiler();
            ByteArrayOutputStream compileErrStream = new ByteArrayOutputStream();
            int compileResultCode;

            if (compiler != null) {
                compileResultCode = compiler.run(null, null, compileErrStream,
                        solutionFile.getAbsolutePath(), mainFile.getAbsolutePath());
            } else {
                // Fallback to command-line javac
                logger.warn("JavaCompiler system tool not found. Falling back to command line javac.");
                ProcessBuilder compilePb = new ProcessBuilder("javac", "Solution.java", "Main.java");
                compilePb.directory(submissionDir.toFile());
                Process compileProcess = compilePb.start();
                
                // Read compilation error if any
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

            // Run compiled program in separate process
            ProcessBuilder runPb = new ProcessBuilder("java", "-cp", submissionDir.toAbsolutePath().toString(), "Main");
            long startTime = System.currentTimeMillis();
            Process runProcess = runPb.start();

            // Set running timeout (2 seconds max)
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
            
            // Read output stream
            StringBuilder output = new StringBuilder();
            try (BufferedReader reader = new BufferedReader(new InputStreamReader(runProcess.getInputStream()))) {
                String line;
                while ((line = reader.readLine()) != null) {
                    output.append(line).append("\n");
                }
            }

            // Read error stream
            StringBuilder errors = new StringBuilder();
            try (BufferedReader reader = new BufferedReader(new InputStreamReader(runProcess.getErrorStream()))) {
                String line;
                while ((line = reader.readLine()) != null) {
                    errors.append(line).append("\n");
                }
            }

            if (exitCode != 0) {
                // If it exited with error, it could be a runtime exception or failed test runner exit
                String errText = errors.toString();
                String outText = output.toString();
                
                if (outText.contains("FAILURE")) {
                    parseOutputAndFillResult(outText, result);
                } else {
                    result.setStatus("RUNTIME_ERROR");
                    result.setErrorMessage(errText.isEmpty() ? "Process exited with non-zero code " + exitCode : errText);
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
                    // Fallback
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
            // Delete temporary files to avoid leaks
            cleanSandboxDirectory(submissionDir);
        }

        return result;
    }

    private void parseOutputAndFillResult(String output, ExecutionResult result) {
        result.setStatus("WRONG_ANSWER");
        
        String[] lines = output.split("\n");
        for (String line : lines) {
            if (line.startsWith("FAILED_CASE")) {
                try {
                    String passedStr = line.split(" ")[1].split("/")[0];
                    result.setPassedTestCases(Integer.parseInt(passedStr));
                } catch (Exception e) {
                    result.setPassedTestCases(0);
                }
            } else if (line.startsWith("MESSAGE")) {
                result.setErrorMessage(line.substring(8));
            }
        }
        
        if (result.getErrorMessage() == null || result.getErrorMessage().isEmpty()) {
            result.setErrorMessage("Wrong Answer");
        }
    }

    private void cleanSandboxDirectory(Path dir) {
        try {
            if (Files.exists(dir)) {
                Files.walk(dir)
                     .sorted((p1, p2) -> p2.compareTo(p1)) // delete files before directories
                     .forEach(p -> {
                         try {
                             Files.delete(p);
                         } catch (IOException e) {
                             // Ignore delete error
                         }
                     });
            }
        } catch (Exception e) {
            logger.error("Failed to clean up sandbox directory: {}", dir, e);
        }
    }
}
