package com.jobtrack.service;

import com.jobtrack.exception.FileStorageException;
import com.jobtrack.exception.ResourceNotFoundException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Set;
import java.util.UUID;

@Service
public class FileStorageService {

    private static final long MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
    private static final Set<String> IMAGE_EXTENSIONS = Set.of("png", "jpg", "jpeg", "webp");
    private static final Set<String> IMAGE_MIME_TYPES = Set.of("image/png", "image/jpeg", "image/jpg", "image/webp");

    private final Path uploadRoot;

    public FileStorageService(@Value("${app.upload.dir:uploads}") String uploadDir) {
        this.uploadRoot = Paths.get(uploadDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(uploadRoot.resolve("resumes"));
            Files.createDirectories(uploadRoot.resolve("photos"));
            Files.createDirectories(uploadRoot.resolve("logos"));
        } catch (IOException e) {
            throw new FileStorageException("Could not initialize upload directories", e);
        }
    }

    public String storeResume(MultipartFile file) {
        validateBaseFile(file);
        String original = sanitizeFilename(file.getOriginalFilename());
        String ext = getExtension(original);
        String contentType = file.getContentType();
        if (!"pdf".equalsIgnoreCase(ext) || (contentType != null && !contentType.equalsIgnoreCase("application/pdf") && !contentType.equalsIgnoreCase("application/octet-stream"))) {
            throw new FileStorageException("Resume must be a valid PDF file");
        }
        verifyPdfMagicBytes(file);
        String storedName = UUID.randomUUID() + ".pdf";
        saveFile(file, uploadRoot.resolve("resumes").resolve(storedName));
        return "/uploads/resumes/" + storedName;
    }

    public String storeImage(MultipartFile file, String folder) {
        validateBaseFile(file);
        String original = sanitizeFilename(file.getOriginalFilename());
        String ext = getExtension(original).toLowerCase();
        String contentType = file.getContentType() != null ? file.getContentType().toLowerCase() : "";
        if (!IMAGE_EXTENSIONS.contains(ext) || (!contentType.isEmpty() && !IMAGE_MIME_TYPES.contains(contentType))) {
            throw new FileStorageException("Image must be PNG, JPG, JPEG, or WEBP format");
        }
        String storedName = UUID.randomUUID() + "." + ext;
        saveFile(file, uploadRoot.resolve(folder).resolve(storedName));
        return "/uploads/" + folder + "/" + storedName;
    }

    public Resource loadResumeResource(String resumeUrl) {
        if (resumeUrl == null || !resumeUrl.startsWith("/uploads/resumes/")) {
            throw new ResourceNotFoundException("Resume file not found");
        }
        String fileName = resumeUrl.substring("/uploads/resumes/".length());
        if (fileName.contains("..") || fileName.contains("/") || fileName.contains("\\")) {
            throw new FileStorageException("Invalid file path");
        }
        Path filePath = uploadRoot.resolve("resumes").resolve(fileName).normalize();
        if (!filePath.startsWith(uploadRoot.resolve("resumes")) || !Files.exists(filePath)) {
            throw new ResourceNotFoundException("Resume file not found on server");
        }
        try {
            return new UrlResource(filePath.toUri());
        } catch (MalformedURLException e) {
            throw new FileStorageException("Unable to load resume file", e);
        }
    }

    private void validateBaseFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new FileStorageException("Please select a non-empty file to upload");
        }
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new FileStorageException("File size exceeds maximum limit of 5MB");
        }
    }

    private void verifyPdfMagicBytes(MultipartFile file) {
        try (InputStream is = file.getInputStream()) {
            byte[] header = new byte[5];
            int read = is.read(header);
            if (read < 5 || header[0] != '%' || header[1] != 'P' || header[2] != 'D' || header[3] != 'F' || header[4] != '-') {
                throw new FileStorageException("Uploaded file is not a valid PDF document");
            }
        } catch (IOException e) {
            throw new FileStorageException("Could not verify PDF file content", e);
        }
    }

    private void saveFile(MultipartFile file, Path target) {
        try (InputStream is = file.getInputStream()) {
            Files.copy(is, target, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            throw new FileStorageException("Failed to store uploaded file", e);
        }
    }

    private String sanitizeFilename(String name) {
        if (name == null || name.isBlank()) {
            return "file";
        }
        return Paths.get(name).getFileName().toString().replaceAll("[^a-zA-Z0-9._-]", "_");
    }

    private String getExtension(String filename) {
        int idx = filename.lastIndexOf('.');
        return (idx >= 0 && idx < filename.length() - 1) ? filename.substring(idx + 1) : "";
    }
}
