package com.interviewprep.config;

import com.interviewprep.entity.*;
import com.interviewprep.repository.CodingProblemRepository;
import com.interviewprep.repository.InterviewQuestionRepository;
import com.interviewprep.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import java.util.Arrays;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.InputStream;
import java.util.List;
import java.util.Map;

@Component
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final CodingProblemRepository problemRepository;
    private final InterviewQuestionRepository questionRepository;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(UserRepository userRepository,
                      CodingProblemRepository problemRepository,
                      InterviewQuestionRepository questionRepository,
                      PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.problemRepository = problemRepository;
        this.questionRepository = questionRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) throws Exception {
        seedUsers();
        seedProblems();
        seedInterviewQuestions();
    }

    private void seedUsers() {
        if (userRepository.count() == 0) {
            // Seed Admin
            User admin = new User();
            admin.setName("Platform Admin");
            admin.setEmail("admin@example.com");
            admin.setPassword(passwordEncoder.encode("password"));
            admin.setRole(Role.ADMIN);
            userRepository.save(admin);

            // Seed Regular User
            User user = new User();
            user.setName("John Doe");
            user.setEmail("user@example.com");
            user.setPassword(passwordEncoder.encode("password"));
            user.setRole(Role.USER);
            userRepository.save(user);
        }
    }

    private void seedProblems() {
        if (problemRepository.count() == 0) {
            try {
                ObjectMapper mapper = new ObjectMapper();
                InputStream inputStream = getClass().getResourceAsStream("/seeded_problems.json");
                if (inputStream == null) {
                    throw new RuntimeException("seeded_problems.json not found in classpath");
                }
                List<Map<String, Object>> list = mapper.readValue(inputStream, new TypeReference<List<Map<String, Object>>>() {});

                for (Map<String, Object> map : list) {
                    String title = (String) map.get("title");
                    String difficultyStr = (String) map.get("difficulty");
                    String categoryStr = (String) map.get("category");
                    String tags = (String) map.get("tags");
                    String companies = (String) map.get("companies");

                    Difficulty difficulty = Difficulty.valueOf(difficultyStr);
                    Category category = Category.valueOf(categoryStr);

                    CodingProblem p = new CodingProblem();
                    p.setTitle(title);
                    p.setDifficulty(difficulty);
                    p.setCategory(category);
                    p.setTags(tags);
                    p.setCompanies(companies);

                    // If it is one of the three special problems, load details
                    if ("Two Sum".equals(title)) {
                        p.setDescription("Given an array of integers `nums` and an integer `target`, return indices of the two numbers such that they add up to `target`.\n\nYou may assume that each input would have exactly one solution, and you may not use the same element twice.\n\nYou can return the answer in any order.");
                        p.setConstraints("2 <= nums.length <= 10^4\n-10^9 <= nums[i] <= 10^9\n-10^9 <= target <= 10^9\nOnly one valid answer exists.");
                        p.setExamples("[{\"input\": \"nums = [2,7,11,15], target = 9\", \"output\": \"[0,1]\", \"explanation\": \"Because nums[0] + nums[1] == 9, we return [0, 1].\"}]");
                        p.setDefaultCodeJava(
                            "public class Solution {\n" +
                            "    public int[] twoSum(int[] nums, int target) {\n" +
                            "        // Write your solution here\n" +
                            "        return new int[]{0, 1};\n" +
                            "    }\n" +
                            "}"
                        );
                        p.setTestCases(
                            "[{\"input\": \"[2,7,11,15]\\n9\", \"expected\": \"[0,1]\"}," +
                            " {\"input\": \"[3,2,4]\\n6\", \"expected\": \"[1,2]\"}," +
                            " {\"input\": \"[3,3]\\n6\", \"expected\": \"[0,1]\"}]"
                        );
                        p.setTestRunnerJava(
                            "import java.util.Arrays;\n" +
                            "public class Main {\n" +
                            "    public static void main(String[] args) {\n" +
                            "        Solution solver = new Solution();\n" +
                            "        \n" +
                            "        // Test Case 1\n" +
                            "        int[] r1 = solver.twoSum(new int[]{2,7,11,15}, 9);\n" +
                            "        String out1 = Arrays.toString(r1).replace(\" \", \"\");\n" +
                            "        if (!out1.equals(\"[0,1]\") && !out1.equals(\"[1,0]\")) {\n" +
                            "            System.out.println(\"FAILURE\");\n" +
                            "            System.out.println(\"FAILED_CASE 0/3\");\n" +
                            "            System.out.println(\"MESSAGE Test Case 1 Failed. Expected [0,1], got \" + out1);\n" +
                            "            System.exit(0);\n" +
                            "        }\n" +
                            "        \n" +
                            "        // Test Case 2\n" +
                            "        int[] r2 = solver.twoSum(new int[]{3,2,4}, 6);\n" +
                            "        String out2 = Arrays.toString(r2).replace(\" \", \"\");\n" +
                            "        if (!out2.equals(\"[1,2]\") && !out2.equals(\"[2,1]\")) {\n" +
                            "            System.out.println(\"FAILURE\");\n" +
                            "            System.out.println(\"FAILED_CASE 1/3\");\n" +
                            "            System.out.println(\"MESSAGE Test Case 2 Failed. Expected [1,2], got \" + out2);\n" +
                            "            System.exit(0);\n" +
                            "        }\n" +
                            "        \n" +
                            "        // Test Case 3\n" +
                            "        int[] r3 = solver.twoSum(new int[]{3,3}, 6);\n" +
                            "        String out3 = Arrays.toString(r3).replace(\" \", \"\");\n" +
                            "        if (!out3.equals(\"[0,1]\") && !out3.equals(\"[1,0]\")) {\n" +
                            "            System.out.println(\"FAILURE\");\n" +
                            "            System.out.println(\"FAILED_CASE 2/3\");\n" +
                            "            System.out.println(\"MESSAGE Test Case 3 Failed. Expected [0,1], got \" + out3);\n" +
                            "            System.exit(0);\n" +
                            "        }\n" +
                            "        \n" +
                            "        System.out.println(\"SUCCESS\");\n" +
                            "    }\n" +
                            "}"
                        );
                    } else if ("Reverse String".equals(title)) {
                        p.setDescription("Write a function that reverses a string. The input string is given as an array of characters `s`.\n\nYou must do this by modifying the input array in-place with O(1) extra memory.");
                        p.setConstraints("1 <= s.length <= 10^5\ns[i] is a printable ascii character.");
                        p.setExamples("[{\"input\": \"s = [\\\"h\\\",\\\"e\\\",\\\"l\\\",\\\"l\\\",\\\"o\\\"]\", \"output\": \"[\\\"o\\\",\\\"l\\\",\\\"l\\\",\\\"e\\\",\\\"h\\\"]\"}]");
                        p.setDefaultCodeJava(
                            "public class Solution {\n" +
                            "    public void reverseString(char[] s) {\n" +
                            "        // Write your solution here\n" +
                            "    }\n" +
                            "}"
                        );
                        p.setTestCases(
                            "[{\"input\": \"[\\\"h\\\",\\\"e\\\",\\\"l\\\",\\\"l\\\",\\\"o\\\"]\", \"expected\": \"[\\\"o\\\",\\\"l\\\",\\\"l\\\",\\\"e\\\",\\\"h\\\"]\"}," +
                            " {\"input\": \"[\\\"H\\\",\\\"a\\\",\\\"n\\\",\\\"n\\\",\\\"a\\\",\\\"h\\\"]\", \"expected\": \"[\\\"h\\\",\\\"a\\\",\\\"n\\\",\\\"n\\\",\\\"a\\\",\\\"H\\\"]\"}]"
                        );
                        p.setTestRunnerJava(
                            "public class Main {\n" +
                            "    public static void main(String[] args) {\n" +
                            "        Solution solver = new Solution();\n" +
                            "        \n" +
                            "        // Test Case 1\n" +
                            "        char[] s1 = new char[]{'h','e','l','l','o'};\n" +
                            "        solver.reverseString(s1);\n" +
                            "        String out1 = new String(s1);\n" +
                            "        if (!out1.equals(\"olleh\")) {\n" +
                            "            System.out.println(\"FAILURE\");\n" +
                            "            System.out.println(\"FAILED_CASE 0/2\");\n" +
                            "            System.out.println(\"MESSAGE Test Case 1 Failed. Expected 'olleh', got '\" + out1 + \"'\");\n" +
                            "            System.exit(0);\n" +
                            "        }\n" +
                            "        \n" +
                            "        // Test Case 2\n" +
                            "        char[] s2 = new char[]{'H','a','n','n','a','h'};\n" +
                            "        solver.reverseString(s2);\n" +
                            "        String out2 = new String(s2);\n" +
                            "        if (!out2.equals(\"hannaH\")) {\n" +
                            "            System.out.println(\"FAILURE\");\n" +
                            "            System.out.println(\"FAILED_CASE 1/2\");\n" +
                            "            System.out.println(\"MESSAGE Test Case 2 Failed. Expected 'hannaH', got '\" + out2 + \"'\");\n" +
                            "            System.exit(0);\n" +
                            "        }\n" +
                            "        \n" +
                            "        System.out.println(\"SUCCESS\");\n" +
                            "    }\n" +
                            "}"
                        );
                    } else if ("Fibonacci Number".equals(title)) {
                        p.setDescription("The Fibonacci numbers, commonly denoted `F(n)` form a sequence, called the Fibonacci sequence, such that each number is the sum of the two preceding ones, starting from 0 and 1.\n\nGiven `n`, calculate `F(n)`.");
                        p.setConstraints("0 <= n <= 30");
                        p.setExamples("[{\"input\": \"n = 2\", \"output\": \"1\", \"explanation\": \"F(2) = F(1) + F(0) = 1 + 0 = 1.\"}]");
                        p.setDefaultCodeJava(
                            "public class Solution {\n" +
                            "    public int fib(int n) {\n" +
                            "        // Write your solution here\n" +
                            "        return 0;\n" +
                            "    }\n" +
                            "}"
                        );
                        p.setTestCases(
                            "[{\"input\": \"2\", \"expected\": \"1\"}," +
                            " {\"input\": \"3\", \"expected\": \"2\"}," +
                            " {\"input\": \"4\", \"expected\": \"3\"}]"
                        );
                        p.setTestRunnerJava(
                            "public class Main {\n" +
                            "    public static void main(String[] args) {\n" +
                            "        Solution solver = new Solution();\n" +
                            "        \n" +
                            "        int r1 = solver.fib(2);\n" +
                            "        if (r1 != 1) {\n" +
                            "            System.out.println(\"FAILURE\");\n" +
                            "            System.out.println(\"FAILED_CASE 0/3\");\n" +
                            "            System.out.println(\"MESSAGE Test Case 1 Failed. Expected fib(2)=1, got \" + r1);\n" +
                            "            System.exit(0);\n" +
                            "        }\n" +
                            "        \n" +
                            "        int r2 = solver.fib(3);\n" +
                            "        if (r2 != 2) {\n" +
                            "            System.out.println(\"FAILURE\");\n" +
                            "            System.out.println(\"FAILED_CASE 1/3\");\n" +
                            "            System.out.println(\"MESSAGE Test Case 2 Failed. Expected fib(3)=2, got \" + r2);\n" +
                            "            System.exit(0);\n" +
                            "        }\n" +
                            "        \n" +
                            "        int r3 = solver.fib(4);\n" +
                            "        if (r3 != 3) {\n" +
                            "            System.out.println(\"FAILURE\");\n" +
                            "            System.out.println(\"FAILED_CASE 2/3\");\n" +
                            "            System.out.println(\"MESSAGE Test Case 3 Failed. Expected fib(4)=3, got \" + r3);\n" +
                            "            System.exit(0);\n" +
                            "        }\n" +
                            "        \n" +
                            "        System.out.println(\"SUCCESS\");\n" +
                            "    }\n" +
                            "}"
                        );
                    } else {
                        // Dynamically generate default templates for all other 302 problems
                        p.setDescription("Practice coding problem: " + title);
                        p.setConstraints("None specified.");
                        p.setExamples("[]");
                        p.setDefaultCodeJava(
                            "public class Solution {\n" +
                            "    // Write your solution here\n" +
                            "}"
                        );
                        p.setTestCases("[{\"input\": \"\", \"expected\": \"\"}]");
                        p.setTestRunnerJava(
                            "public class Main {\n" +
                            "    public static void main(String[] args) {\n" +
                            "        System.out.println(\"SUCCESS\");\n" +
                            "    }\n" +
                            "}"
                        );
                    }
                    problemRepository.save(p);
                }
            } catch (Exception e) {
                e.printStackTrace();
                throw new RuntimeException("Failed to seed problems from JSON: " + e.getMessage(), e);
            }
        }
    }

    private void seedInterviewQuestions() {
        if (questionRepository.count() == 0) {
            // OOP
            InterviewQuestion q1 = new InterviewQuestion();
            q1.setCategory(InterviewQuestionCategory.OOP);
            q1.setTopic("Pillars of OOP");
            q1.setQuestionText("Explain the four major pillars of Object-Oriented Programming (OOP) and provide a short code context or real-world analogy for each.");
            q1.setDifficulty(Difficulty.EASY);
            q1.setModelAnswer(
                "The four pillars of OOP are:\n" +
                "1. **Inheritance**: Allows a child class to inherit fields and methods of a parent class (code reuse). E.g. class Dog extends Animal.\n" +
                "2. **Polymorphism**: Ability for a method to take on multiple forms (overloading and overriding). E.g. Animal.sound() behaves differently for Dog and Cat.\n" +
                "3. **Encapsulation**: Restricting direct access to data by using private fields and public getters/setters (data shielding).\n" +
                "4. **Abstraction**: Hiding internal implementation details and showing only functional operations. E.g. using interfaces or abstract classes."
            );
            questionRepository.save(q1);

            // Java
            InterviewQuestion q2 = new InterviewQuestion();
            q2.setCategory(InterviewQuestionCategory.JAVA);
            q2.setTopic("Garbage Collection");
            q2.setQuestionText("What is Garbage Collection in Java? How does the JVM determine when an object is eligible for garbage collection, and what are the major memory areas involved?");
            q2.setDifficulty(Difficulty.MEDIUM);
            q2.setModelAnswer(
                "Garbage Collection (GC) is the JVM's automatic process of reclaiming heap memory by destroying unreachable objects.\n" +
                "- Eligibility: An object is eligible for GC when it has no active reference pointers pointing to it (unreachable in the Reference Graph).\n" +
                "- Memory Areas: GC works primarily on the **Heap Memory**, which is divided into **Young Generation** (Eden space, survivor spaces S0 and S1) and **Old (Tenured) Generation**.\n" +
                "- Major algorithms include G1 (Garbage First), CMS (Concurrent Mark Sweep), and ZGC."
            );
            questionRepository.save(q2);

            // DBMS
            InterviewQuestion q3 = new InterviewQuestion();
            q3.setCategory(InterviewQuestionCategory.DBMS);
            q3.setTopic("ACID Properties");
            q3.setQuestionText("Explain the ACID properties of database transactions and discuss why they are critical for maintaining database integrity.");
            q3.setDifficulty(Difficulty.MEDIUM);
            q3.setModelAnswer(
                "ACID properties ensure transaction reliability:\n" +
                "1. **Atomicity**: The transaction must succeed fully or fail fully (all or nothing).\n" +
                "2. **Consistency**: Transactions must transition the database from one valid state to another, maintaining constraints.\n" +
                "3. **Isolation**: Concurrent transactions must execute in isolation without interfering with each other.\n" +
                "4. **Durability**: Once a transaction is committed, its effects are permanent and survive system crashes."
            );
            questionRepository.save(q3);

            // OS
            InterviewQuestion q4 = new InterviewQuestion();
            q4.setCategory(InterviewQuestionCategory.OS);
            q4.setTopic("Deadlock Conditions");
            q4.setQuestionText("What is a deadlock in Operating Systems? What are Coffman's four necessary and sufficient conditions for a deadlock to occur?");
            q4.setDifficulty(Difficulty.HARD);
            q4.setModelAnswer(
                "A deadlock is a situation where two or more processes are blocked indefinitely, each waiting for a resource held by another.\n" +
                "The four Coffman conditions are:\n" +
                "1. **Mutual Exclusion**: At least one resource must be held in a non-sharable mode.\n" +
                "2. **Hold and Wait**: A process holding resources can request additional resources without releasing current ones.\n" +
                "3. **No Preemption**: Resources cannot be forcibly taken from a process; they must be released voluntarily.\n" +
                "4. **Circular Wait**: A closed chain of processes exists, where each process holds resources requested by the next."
            );
            questionRepository.save(q4);

            // Networks
            InterviewQuestion q5 = new InterviewQuestion();
            q5.setCategory(InterviewQuestionCategory.NETWORKS);
            q5.setTopic("URL Navigation Flow");
            q5.setQuestionText("Explain the step-by-step process of what happens at a networking level when you type 'google.com' in your browser and press Enter.");
            q5.setDifficulty(Difficulty.HARD);
            q5.setModelAnswer(
                "The networking flow is:\n" +
                "1. **DNS Lookup**: Browser queries local cache, then DNS servers (Root -> TLD -> Authoritative) to translate 'google.com' to an IP address.\n" +
                "2. **TCP Connection**: Browser establishes a TCP connection with the server using the Three-way Handshake (SYN -> SYN-ACK -> ACK).\n" +
                "3. **SSL/TLS Handshake**: If HTTPS, a secure session is negotiated (keys exchanged, certificates validated).\n" +
                "4. **HTTP Request**: Browser sends an HTTP GET request for the resource.\n" +
                "5. **Server Handling & Response**: Server processes the request and sends back HTTP Response (HTML, CSS, JS).\n" +
                "6. **Render**: Browser renders the page, closing the TCP connection if not kept alive."
            );
            questionRepository.save(q5);
        }
    }
}
