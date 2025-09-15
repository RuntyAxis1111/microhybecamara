import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Video, 
  Square, 
  Play, 
  RotateCcw, 
  Check, 
  Upload, 
  X, 
  AlertCircle,
  Clock
} from 'lucide-react';
import { uploadVacationVideo } from '../../lib/storage';

interface VideoRecorderProps {
  isOpen: boolean;
  onClose: () => void;
  onVideoConfirmed: (videoUrl: string) => void;
  employeeName: string;
  startDate: string;
  endDate: string;
}

const VideoRecorder: React.FC<VideoRecorderProps> = ({
  isOpen,
  onClose,
  onVideoConfirmed,
  employeeName,
  startDate,
  endDate
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordingTime, setRecordingTime] = useState(0);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [showFileUpload, setShowFileUpload] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const MAX_RECORDING_TIME = 30; // 30 seconds

  useEffect(() => {
    if (isOpen) {
      initializeCamera();
    } else {
      cleanup();
    }

    return cleanup;
  }, [isOpen]);

  const initializeCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: true, 
        audio: true 
      });
      
      streamRef.current = stream;
      setHasPermission(true);
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (error) {
      console.error('Camera access denied:', error);
      setHasPermission(false);
      setShowFileUpload(true);
    }
  };

  const cleanup = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsRecording(false);
    setRecordingTime(0);
    setRecordedBlob(null);
    setHasPermission(null);
    setShowFileUpload(false);
  };

  const startRecording = () => {
    if (!streamRef.current) return;

    chunksRef.current = [];
    const mediaRecorder = new MediaRecorder(streamRef.current);
    mediaRecorderRef.current = mediaRecorder;

    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        chunksRef.current.push(event.data);
      }
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'video/webm' });
      setRecordedBlob(blob);
    };

    mediaRecorder.start();
    setIsRecording(true);
    setRecordingTime(0);

    // Start timer
    timerRef.current = setInterval(() => {
      setRecordingTime(prev => {
        const newTime = prev + 1;
        if (newTime >= MAX_RECORDING_TIME) {
          stopRecording();
          return MAX_RECORDING_TIME;
        }
        return newTime;
      });
    }, 1000);
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  const retakeVideo = () => {
    setRecordedBlob(null);
    setRecordingTime(0);
  };

  const handleVideoConfirmed = (videoUrl: string) => {
    onVideoConfirmed(videoUrl);
  };

  const confirmVideo = () => {
    if (recordedBlob) {
      handleVideoUpload(recordedBlob, employeeName);
    }
  };

  const handleVideoUpload = async (blob: Blob, fileName: string) => {
    setIsUploading(true);
    setUploadError(null);

    console.log('Attempting to upload video...');
    
    try {
      const result = await uploadVacationVideo(blob, fileName);
      
      console.log('Upload result:', result);
      
      if (result.success && result.url) {
        console.log('Video uploaded successfully to:', result.url);
        handleVideoConfirmed(result.url);
        onClose();
      } else {
        console.error('Upload failed:', result.error);
        setUploadError(result.error || 'Error uploading video');
      }
    } catch (error) {
      console.error('Unexpected upload error:', error);
      setUploadError('Error inesperado al subir el video');
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Check file size (20MB max)
      if (file.size > 20 * 1024 * 1024) {
        alert('El archivo es muy grande. Máximo 20MB permitido.');
        return;
      }

      // Check file type
      if (!file.type.startsWith('video/')) {
        alert('Por favor selecciona un archivo de video válido.');
        return;
      }

      handleVideoUpload(file, employeeName);
    }
  };

  const formatTime = (seconds: number) => {
    return `${Math.floor(seconds / 60)}:${(seconds % 60).toString().padStart(2, '0')}`;
  };

  const formatDates = (start: string, end: string) => {
    if (!start || !end) return '';
    
    const startDate = new Date(start).toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
    
    const endDate = new Date(end).toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
    
    return `${startDate} al ${endDate}`;
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <motion.div
          className="bg-white rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto"
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-accent/10 rounded-lg">
                <Video className="w-6 h-6 text-accent" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900">
                Confirmación en Video
              </h2>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors duration-200"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>

          {/* Instructions */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <h3 className="font-semibold text-blue-900 mb-2">
              Instrucciones para la grabación:
            </h3>
            <p className="text-blue-800 text-sm leading-relaxed">
              Di en voz alta: <strong>"Yo, {employeeName}, solicito mis vacaciones del {formatDates(startDate, endDate)} y confirmo esta solicitud."</strong>
            </p>
          </div>

          {/* Camera Permission Check */}
          {hasPermission === false && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
              <div className="flex items-center space-x-2">
                <AlertCircle className="w-5 h-5 text-yellow-600" />
                <p className="text-yellow-800 font-medium">
                  No se pudo acceder a la cámara
                </p>
              </div>
              <p className="text-yellow-700 text-sm mt-2">
                Puedes subir un archivo de video en su lugar (máximo 20MB, formato .mp4).
              </p>
            </div>
          )}

          {/* Video Recording Area */}
          {hasPermission !== false && (
            <div className="mb-6">
              <div className="relative bg-gray-900 rounded-lg overflow-hidden aspect-video">
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                />
                
                {/* Recording Indicator */}
                {isRecording && (
                  <div className="absolute top-4 left-4 flex items-center space-x-2">
                    <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />
                    <span className="text-white font-medium">REC</span>
                  </div>
                )}

                {/* Timer */}
                {isRecording && (
                  <div className="absolute top-4 right-4 bg-black/50 text-white px-3 py-1 rounded-full">
                    <div className="flex items-center space-x-1">
                      <Clock className="w-4 h-4" />
                      <span className="font-mono">
                        {formatTime(recordingTime)} / {formatTime(MAX_RECORDING_TIME)}
                      </span>
                    </div>
                  </div>
                )}

                {/* Recorded Video Preview */}
                {recordedBlob && (
                  <div className="absolute inset-0 bg-black flex items-center justify-center">
                    <video
                      src={URL.createObjectURL(recordedBlob)}
                      controls
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>

              {/* Recording Controls */}
              <div className="flex justify-center space-x-4 mt-4">
                {!recordedBlob && !isRecording && (
                  <button
                    onClick={startRecording}
                    className="flex items-center space-x-2 px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors duration-200"
                  >
                    <Video className="w-5 h-5" />
                    <span>Iniciar Grabación</span>
                  </button>
                )}

                {isRecording && (
                  <button
                    onClick={stopRecording}
                    className="flex items-center space-x-2 px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors duration-200"
                  >
                    <Square className="w-5 h-5" />
                    <span>Detener</span>
                  </button>
                )}

                {recordedBlob && (
                  <>
                    <button
                      onClick={retakeVideo}
                      className="flex items-center space-x-2 px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors duration-200"
                    >
                      <RotateCcw className="w-5 h-5" />
                      <span>Regrabar</span>
                    </button>
                    
                    <button
                      onClick={confirmVideo}
                      disabled={isUploading}
                      className={`flex items-center space-x-2 px-6 py-3 rounded-lg transition-colors duration-200 ${
                        isUploading 
                          ? 'bg-gray-400 cursor-not-allowed' 
                          : 'bg-green-600 text-white hover:bg-green-700'
                      }`}
                    >
                      {isUploading ? (
                        <>
                          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Subiendo...</span>
                        </>
                      ) : (
                        <>
                          <Check className="w-5 h-5" />
                          <span>Usar este video</span>
                        </>
                      )}
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {/* File Upload Fallback */}
          {(hasPermission === false || showFileUpload) && (
            <div className="mb-6">
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-accent transition-colors duration-200">
                <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Subir archivo de video
                </h3>
                <p className="text-gray-600 mb-4">
                  Selecciona un archivo .mp4 (máximo 20MB)
                </p>
                
                <input
                  type="file"
                  accept="video/*"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="video-upload"
                />
                
                <label
                  htmlFor="video-upload"
                  className="inline-flex items-center space-x-2 px-6 py-3 bg-accent text-white rounded-lg hover:bg-accent-pink cursor-pointer transition-colors duration-200"
                >
                  <Upload className="w-5 h-5" />
                  <span>Seleccionar archivo</span>
                </label>
              </div>

              {recordedBlob && (
                <div className="mt-4">
                  <div className="bg-gray-100 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <Video className="w-5 h-5 text-accent" />
                        <span className="text-gray-700 font-medium">
                          Video seleccionado ({(recordedBlob.size / (1024 * 1024)).toFixed(1)} MB)
                        </span>
                      </div>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => setRecordedBlob(null)}
                          disabled={isUploading}
                          className={`px-4 py-2 rounded-lg transition-colors duration-200 ${
                            isUploading 
                              ? 'bg-gray-400 cursor-not-allowed' 
                              : 'bg-gray-600 text-white hover:bg-gray-700'
                          }`}
                        >
                          Cambiar
                        </button>
                        <button
                          onClick={confirmVideo}
                          disabled={isUploading}
                          className={`px-4 py-2 rounded-lg transition-colors duration-200 ${
                            isUploading 
                              ? 'bg-gray-400 cursor-not-allowed' 
                              : 'bg-green-600 text-white hover:bg-green-700'
                          }`}
                        >
                          {isUploading ? 'Subiendo...' : 'Usar este video'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Upload Error */}
          {uploadError && (
            <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex items-center space-x-2">
                <AlertCircle className="w-5 h-5 text-red-600" />
                <p className="text-red-800 font-medium">
                  Error al subir video
                </p>
              </div>
              <p className="text-red-700 text-sm mt-1">
                {uploadError}
              </p>
              <button
                onClick={() => setUploadError(null)}
                className="mt-2 text-red-600 hover:text-red-800 text-sm underline"
              >
                Intentar de nuevo
              </button>
            </div>
          )}

          {/* Privacy Notice */}
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
            <div className="flex items-start space-x-2">
              <div className="text-lg">🔒</div>
              <div>
                <h4 className="font-semibold text-gray-900 mb-1">
                  Privacidad y Seguridad
                </h4>
                <p className="text-gray-600 text-sm">
                  Tu video se guarda solo como constancia interna de RH. Acceso restringido a RH y a ti.
                </p>
              </div>
            </div>
          </div>

          {/* Alternative Option */}
          {hasPermission !== false && !showFileUpload && (
            <div className="mt-4 text-center">
              <button
                onClick={() => setShowFileUpload(true)}
                className="text-accent hover:text-accent-pink transition-colors duration-200 text-sm underline"
              >
                ¿Prefieres subir un archivo de video?
              </button>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default VideoRecorder;