package com.maridodealuguel.category

import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController

data class CategoryResponse(
    val id: Int,
    val name: String,
    val icon: String,
    val color: String,
    val description: String?
)

@RestController
@RequestMapping("/api/categories")
class ServiceCategoryController(
    private val categoryRepository: ServiceCategoryRepository
) {

    @GetMapping
    fun getAllCategories(): ResponseEntity<List<CategoryResponse>> {
        val categories = categoryRepository.findAll().map { cat ->
            CategoryResponse(
                id = cat.id,
                name = cat.name,
                icon = cat.icon,
                color = cat.color,
                description = cat.description
            )
        }
        return ResponseEntity.ok(categories)
    }
}
