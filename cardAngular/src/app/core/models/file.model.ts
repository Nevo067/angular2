/**
 * Modèle pour l'upload de fichiers
 */
export interface FileUploadResponse {
  fileName: string;
  originalName?: string;
  size?: number;
  mimeType?: string;
  url: string;
}

/**
 * Modèle pour la réponse d'upload
 */
export interface UploadResponse {
  success: boolean;
  message?: string;
  file?: FileUploadResponse;
  fileName?: string;
  url?: string;
}

/**
 * Entrée de la galerie d'images uploadées
 */
export interface GalleryImage {
  fileName: string;
  url: string;
}

/**
 * Modèle pour les informations d'un fichier
 */
export interface FileInfo {
  fileName: string;
  originalName: string;
  size: number;
  mimeType: string;
  uploadDate: Date;
  url: string;
}
