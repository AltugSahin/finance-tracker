package com.altug.finance.importer;

import com.altug.finance.auth.CurrentUserId;
import java.io.IOException;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/imports")
public class ImportController {

    private final ImportService importService;

    ImportController(ImportService importService) {
        this.importService = importService;
    }

    @GetMapping("/profiles")
    public List<String> profiles() {
        return importService.profiles();
    }

    @PostMapping(value = "/preview", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public PreviewResponse preview(
            @CurrentUserId Long userId,
            @RequestPart MultipartFile file,
            @RequestParam Long accountId,
            @RequestParam String profile) throws IOException {
        return importService.preview(userId, accountId, profile, file.getBytes());
    }

    @PostMapping(value = "/commit", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public CommitResponse commit(
            @CurrentUserId Long userId,
            @RequestPart MultipartFile file,
            @RequestParam Long accountId,
            @RequestParam String profile) throws IOException {
        return importService.commit(userId, accountId, profile, file.getOriginalFilename(), file.getBytes());
    }

    @GetMapping
    public List<BatchResponse> list(@CurrentUserId Long userId) {
        return importService.list(userId);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void undo(@CurrentUserId Long userId, @PathVariable Long id) {
        importService.undo(userId, id);
    }
}
