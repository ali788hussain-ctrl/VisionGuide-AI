import { useRef, useState, useEffect } from "react";

function Camera() {
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [isCameraOn, setIsCameraOn] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Start camera
  const startCamera = async () => {
    setError("");
    setResult(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });

      streamRef.current = stream;
      videoRef.current.srcObject = stream;

      await videoRef.current.play();
      setIsCameraOn(true);
    } catch (err) {
      setError(err.message || "Unable to access camera.");
    }
  };

  // Stop camera
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setIsCameraOn(false);
    setResult(null);
    setError("");
  };

  // Capture frame and send it to YOLO through FastAPI
  const analyzeFrame = async () => {
    if (!videoRef.current || !isCameraOn || isAnalyzing) {
      return;
    }

    setError("");
    setResult(null);
    setIsAnalyzing(true);

    try {
      const video = videoRef.current;

      if (!video.videoWidth || !video.videoHeight) {
        throw new Error("Camera frame is not ready. Try again.");
      }

      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      const context = canvas.getContext("2d");

      if (!context) {
        throw new Error("Could not capture camera frame.");
      }

      context.drawImage(video, 0, 0, canvas.width, canvas.height);

      const blob = await new Promise((resolve) => {
        canvas.toBlob(resolve, "image/jpeg", 0.85);
      });

      if (!blob) {
        throw new Error("Could not create camera image.");
      }

      const formData = new FormData();
      formData.append("file", blob, "camera-frame.jpg");

      const response = await fetch(
        "http://127.0.0.1:8000/api/camera/frame",
        {
          method: "POST",
          body: formData,
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(
          errorData?.detail || `Backend error: ${response.status}`
        );
      }

      const data = await response.json();
      setResult(data);

    } catch (err) {
      console.error("Frame analysis error:", err);
      setError(err.message || "Frame analysis failed.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Release camera when component is removed
  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  return (
    <div className="camera-container">
      <h2>VisionGuide AI Camera</h2>

      <div className="video-wrapper">
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
        />

        {!isCameraOn && (
          <div className="camera-placeholder">
            Camera is currently off
          </div>
        )}
      </div>

      <div className="camera-controls">
        <button onClick={startCamera} disabled={isCameraOn}>
          Start Camera
        </button>

        <button onClick={stopCamera} disabled={!isCameraOn}>
          Stop Camera
        </button>

        <button
          onClick={analyzeFrame}
          disabled={!isCameraOn || isAnalyzing}
        >
          {isAnalyzing ? "Analyzing..." : "Analyze Frame"}
        </button>
      </div>

      <p>
        Status: {isCameraOn ? "Camera is ON" : "Camera is OFF"}
      </p>

      {error && (
        <p className="camera-error">
          {error}
        </p>
      )}

      {result?.object_detection && (
        <div className="detection-results">
          <h3>Detection Results</h3>

          <p>
            Total Objects Detected:{" "}
            <strong>{result.object_detection.total_objects}</strong>
          </p>

          {result.object_detection.detections.length > 0 ? (
            result.object_detection.detections.map((item, index) => (
              <div key={index} className="detection-item">
                <h4>{item.object.toUpperCase()}</h4>

                <p>
                  Confidence: {(item.confidence * 100).toFixed(1)}%
                </p>

                <p>Position: {item.position}</p>
              </div>
            ))
          ) : (
            <p>No objects detected.</p>
          )}

          <p>
            Inference Time:{" "}
            {result.object_detection.inference_time_ms} ms
          </p>
        </div>
      )}
    </div>
  );
}

export default Camera;