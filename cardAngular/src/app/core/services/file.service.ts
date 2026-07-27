import { Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { HttpClient, HttpEvent, HttpEventType, HttpProgressEvent } from '@angular/common/http';
import { map, catchError, filter } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { FileUploadResponse, UploadResponse, FileInfo, GalleryImage } from '../models';

@Injectable({
  providedIn: 'root'
})
export class FileService {
  private readonly baseUrl: string;

  constructor(private http: HttpClient) {
    this.baseUrl = environment.apiUrl || 'http://localhost:8080/api';
  }

  /**
   * Liste toutes les images déjà uploadées (galerie)
   */
    listImages(): Observable<GalleryImage[]> {
    return this.http.get<GalleryImage[]>(`${this.baseUrl}/files/gallery`).pipe(
      map(images => (images || []).map(img => ({
        fileName: img.fileName,
        url: this.toAbsoluteUrl(img.url || `/api/files/images/${img.fileName}`)
      }))),
      catchError(this.handleError)
    );
  }

  /**
   * Upload un fichier
   */
  uploadFile(file: File): Observable<UploadResponse> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('fileName', file.name);

    return this.http.post<{ fileName: string; url?: string }>(`${this.baseUrl}/files/upload`, formData)
      .pipe(
        map(response => {
          const fileName = response.fileName;
          const url = this.toAbsoluteUrl(response.url || `/api/files/images/${fileName}`);
          return {
            success: true,
            message: 'Upload réussi',
            fileName,
            url,
            file: {
              fileName,
              originalName: file.name,
              url
            } as FileUploadResponse
          } as UploadResponse;
        }),
        catchError(this.handleError)
      );
  }

  /**
   * Upload un fichier avec progression
   */
  uploadFileWithProgress(file: File): Observable<HttpProgressEvent> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('fileName', file.name);

    return this.http.post(`${this.baseUrl}/files/upload`, formData, {
      reportProgress: true,
      observe: 'events'
    }).pipe(
      map((event: HttpEvent<any>) => {
        if (event.type === HttpEventType.UploadProgress) {
          return event as HttpProgressEvent;
        }
        return null;
      }),
      filter(event => event !== null),
      catchError(this.handleError)
    );
  }

  /**
   * Récupère une image par son nom de fichier
   */
  getImage(fileName: string): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/files/images/${fileName}`, {
      responseType: 'blob'
    }).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Récupère l'URL d'une image
   */
  getImageUrl(fileName: string): string {
    return `${this.baseUrl}/files/images/${fileName}`;
  }

  /**
   * Supprime un fichier (non implémenté côté API pour l'instant)
   */
  deleteFile(fileName: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/files/images/${fileName}`)
      .pipe(
        catchError(this.handleError)
      );
  }

  /**
   * Récupère les informations d'un fichier
   */
  getFileInfo(fileName: string): Observable<FileInfo> {
    return this.http.get<FileInfo>(`${this.baseUrl}/files/info/${fileName}`)
      .pipe(
        catchError(this.handleError)
      );
  }

  private toAbsoluteUrl(url: string): string {
    if (!url) {
      return url;
    }
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:')) {
      return url;
    }
    if (url.startsWith('/api/')) {
      return `${this.baseUrl}${url.substring(4)}`;
    }
    if (url.startsWith('/')) {
      return `${this.baseUrl}${url}`;
    }
    return `${this.baseUrl}/files/images/${url}`;
  }

  private handleError(error: any): Observable<never> {
    let errorMessage = 'Une erreur est survenue lors de l\'opération sur le fichier';

    if (error.error instanceof ErrorEvent) {
      errorMessage = `Erreur: ${error.error.message}`;
    } else {
      if (error.error && error.error.message) {
        errorMessage = error.error.message;
      } else {
        errorMessage = `Erreur ${error.status}: ${error.statusText}`;
      }
    }

    console.error('Erreur FileService:', errorMessage);
    return throwError(() => new Error(errorMessage));
  }
}
