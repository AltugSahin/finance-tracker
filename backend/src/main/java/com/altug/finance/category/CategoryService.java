package com.altug.finance.category;

import com.altug.finance.common.error.BadRequestException;
import com.altug.finance.common.error.ConflictException;
import com.altug.finance.common.error.ResourceNotFoundException;
import com.altug.finance.recurring.RecurringRuleRepository;
import com.altug.finance.transaction.TransactionRepository;
import java.util.Arrays;
import java.util.List;
import java.util.Objects;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class CategoryService {

    private static final String DUPLICATE_NAME = "A category with this name and type already exists.";
    private static final String IN_USE = "The category is in use and cannot be deleted.";

    private final CategoryRepository categories;
    private final TransactionRepository transactions;
    private final RecurringRuleRepository recurringRules;

    CategoryService(
            CategoryRepository categories,
            TransactionRepository transactions,
            RecurringRuleRepository recurringRules) {
        this.categories = categories;
        this.transactions = transactions;
        this.recurringRules = recurringRules;
    }

    /** Seeds a new user's categories; {@code locale} is "tr" for Turkish, anything else is English. */
    public void createDefaults(Long userId, String locale) {
        categories.saveAll(Arrays.stream(DefaultCategory.values())
                .map(category -> category.toCategory(userId, locale))
                .toList());
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> list(Long userId, CategoryType type) {
        List<Category> found = type == null
                ? categories.findByUserIdOrderByTypeAscNameAsc(userId)
                : categories.findByUserIdAndTypeOrderByName(userId, type);
        return found.stream().map(CategoryResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public CategoryResponse get(Long userId, Long id) {
        return CategoryResponse.from(find(userId, id));
    }

    public CategoryResponse create(Long userId, CreateCategoryRequest request) {
        if (categories.existsByUserIdAndNameAndType(userId, request.name(), request.type())) {
            throw new ConflictException(DUPLICATE_NAME);
        }
        if (request.parentId() != null) {
            requireUsableParent(userId, request.parentId(), request.type());
        }
        return save(new Category(
                userId, request.name(), request.type(), request.parentId(), request.color()));
    }

    public CategoryResponse update(Long userId, Long id, UpdateCategoryRequest request) {
        Category category = find(userId, id);
        if (categories.existsByUserIdAndNameAndTypeAndIdNot(userId, request.name(), category.getType(), id)) {
            throw new ConflictException(DUPLICATE_NAME);
        }
        Long parentId = request.parentId();
        if (parentId != null && !Objects.equals(parentId, category.getParentId())) {
            if (parentId.equals(id)) {
                throw new BadRequestException("A category cannot be its own parent.");
            }
            if (categories.existsByParentId(id)) {
                throw new BadRequestException("A category with subcategories cannot become a subcategory.");
            }
            requireUsableParent(userId, parentId, category.getType());
        }
        category.update(request.name(), parentId, request.color());
        return save(category);
    }

    public void delete(Long userId, Long id) {
        Category category = find(userId, id);
        if (categories.existsByParentId(id)
                || transactions.existsByCategoryId(id)
                || recurringRules.existsByCategoryId(id)) {
            throw new ConflictException(IN_USE);
        }
        try {
            categories.delete(category);
            categories.flush();
        } catch (DataIntegrityViolationException ex) {
            // Something started referencing the category concurrently
            throw new ConflictException(IN_USE);
        }
    }

    /** Only one level of nesting: the parent must be a top-level category of the same type. */
    private void requireUsableParent(Long userId, Long parentId, CategoryType type) {
        Category parent = categories.findByIdAndUserId(parentId, userId)
                .orElseThrow(() -> new BadRequestException("Parent category not found."));
        if (parent.getType() != type) {
            throw new BadRequestException("Parent category must have the same type.");
        }
        if (parent.getParentId() != null) {
            throw new BadRequestException("A subcategory cannot be a parent.");
        }
    }

    private Category find(Long userId, Long id) {
        return categories.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Category"));
    }

    private CategoryResponse save(Category category) {
        try {
            return CategoryResponse.from(categories.saveAndFlush(category));
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException(DUPLICATE_NAME);
        }
    }
}
