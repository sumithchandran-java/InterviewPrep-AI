package com.interviewprep.service;

import com.interviewprep.dto.ProblemDto;
import com.interviewprep.entity.Category;
import com.interviewprep.entity.CodingProblem;
import com.interviewprep.entity.Difficulty;
import com.interviewprep.repository.CodingProblemRepository;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.ArrayList;
import java.util.List;

@Service
public class CodingProblemService {

    private final CodingProblemRepository problemRepository;

    public CodingProblemService(CodingProblemRepository problemRepository) {
        this.problemRepository = problemRepository;
    }

    @Transactional(readOnly = true)
    public Page<ProblemDto> getProblems(String category, String difficulty, String company, String search, Pageable pageable) {
        Specification<CodingProblem> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (category != null && !category.trim().isEmpty()) {
                try {
                    Category cat = Category.valueOf(category.toUpperCase());
                    predicates.add(cb.equal(root.get("category"), cat));
                } catch (IllegalArgumentException e) {
                    // Ignore invalid enum value
                }
            }

            if (difficulty != null && !difficulty.trim().isEmpty()) {
                try {
                    Difficulty diff = Difficulty.valueOf(difficulty.toUpperCase());
                    predicates.add(cb.equal(root.get("difficulty"), diff));
                } catch (IllegalArgumentException e) {
                    // Ignore invalid enum value
                }
            }

            if (company != null && !company.trim().isEmpty()) {
                // Case-insensitive like search in comma separated values
                predicates.add(cb.like(cb.lower(root.get("companies")), "%" + company.toLowerCase() + "%"));
            }

            if (search != null && !search.trim().isEmpty()) {
                Predicate titleLike = cb.like(cb.lower(root.get("title")), "%" + search.toLowerCase() + "%");
                Predicate descLike = cb.like(cb.lower(root.get("description")), "%" + search.toLowerCase() + "%");
                predicates.add(cb.or(titleLike, descLike));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        return problemRepository.findAll(spec, pageable).map(this::mapToDto);
    }

    @Transactional(readOnly = true)
    public ProblemDto getProblemById(Long id) {
        CodingProblem problem = problemRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Coding problem not found with ID: " + id));
        return mapToDto(problem);
    }

    @Transactional
    public ProblemDto createProblem(ProblemDto dto) {
        CodingProblem problem = new CodingProblem();
        updateProblemFromDto(problem, dto);
        CodingProblem saved = problemRepository.save(problem);
        return mapToDto(saved);
    }

    @Transactional
    public ProblemDto updateProblem(Long id, ProblemDto dto) {
        CodingProblem problem = problemRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Coding problem not found with ID: " + id));
        updateProblemFromDto(problem, dto);
        CodingProblem saved = problemRepository.save(problem);
        return mapToDto(saved);
    }

    @Transactional
    public void deleteProblem(Long id) {
        if (!problemRepository.existsById(id)) {
            throw new IllegalArgumentException("Coding problem not found with ID: " + id);
        }
        problemRepository.deleteById(id);
    }

    private void updateProblemFromDto(CodingProblem problem, ProblemDto dto) {
        problem.setTitle(dto.getTitle());
        problem.setDescription(dto.getDescription());
        problem.setDifficulty(Difficulty.valueOf(dto.getDifficulty().toUpperCase()));
        problem.setCategory(Category.valueOf(dto.getCategory().toUpperCase()));
        problem.setTags(dto.getTags());
        problem.setConstraints(dto.getConstraints());
        problem.setExamples(dto.getExamples());
        problem.setDefaultCodeJava(dto.getDefaultCodeJava());
        problem.setTestCases(dto.getTestCases());
        problem.setTestRunnerJava(dto.getTestRunnerJava());
        problem.setCompanies(dto.getCompanies());
    }

    public ProblemDto mapToDto(CodingProblem p) {
        return new ProblemDto(
                p.getId(),
                p.getTitle(),
                p.getDescription(),
                p.getDifficulty().name(),
                p.getCategory().name(),
                p.getTags(),
                p.getConstraints(),
                p.getExamples(),
                p.getDefaultCodeJava(),
                p.getTestCases(),
                p.getTestRunnerJava(),
                p.getCompanies()
        );
    }
}
