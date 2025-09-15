import { supabase } from './supabase';

export interface VideoUploadResult {
  success: boolean;
  url?: string;
  error?: string;
}

export const uploadVacationVideo = async (
  videoBlob: Blob,
  employeeName: string,
  userEmail?: string
): Promise<VideoUploadResult> => {
  try {
    console.log('Starting video upload for:', employeeName);
    console.log('Video blob size:', videoBlob.size, 'bytes');
    
    // Generate unique filename
    const timestamp = Date.now();
    // Use email as folder name for better organization
    const folderName = userEmail || employeeName.toLowerCase().replace(/[^a-z0-9]/g, '-');
    const fileName = `${folderName}/${timestamp}-vacation-confirmation.webm`;

    console.log('Uploading to path:', fileName);
    
    // Upload to public bucket (no RLS issues)
    const { data, error } = await supabase.storage
      .from('SolicitudVacacionesVideos')
      .upload(fileName, videoBlob, {
        cacheControl: '3600',
        upsert: false,
        contentType: videoBlob.type || 'video/webm'
      });

    if (error) {
      console.error('Storage upload error:', error);
      return {
        success: false,
        error: `Error uploading video: ${error.message}`
      };
    }

    console.log('Upload successful, path:', data.path);
    
    // Get public URL since bucket is public
    const { data: urlData } = supabase.storage
      .from('SolicitudVacacionesVideos')
      .getPublicUrl(data.path);

    console.log('Public URL generated:', urlData.publicUrl);
    
    return {
      success: true,
      url: urlData.publicUrl
    };

  } catch (error) {
    console.error('Unexpected error uploading video:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    };
  }
};

export const deleteVacationVideo = async (videoUrl: string): Promise<boolean> => {
  try {
    // Extract path from public URL
    const urlParts = videoUrl.split('/storage/v1/object/public/SolicitudVacacionesVideos/');
    if (urlParts.length < 2) {
      console.error('Invalid video URL format');
      return false;
    }

    const filePath = urlParts[1];

    const { error } = await supabase.storage
      .from('SolicitudVacacionesVideos')
      .remove([filePath]);

    if (error) {
      console.error('Error deleting video:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Unexpected error deleting video:', error);
    return false;
  }
};