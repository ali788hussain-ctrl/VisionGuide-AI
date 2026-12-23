
from pathlib import Path
from time import perf_counter

from ultralytics import YOLO


# Locate the pretrained model in the backend directory
MODEL_PATH = Path(__file__).resolve().parents[2] / "yolo11n.pt"

if not MODEL_PATH.exists():
    raise FileNotFoundError(
        f"YOLO model not found at: {MODEL_PATH}"
    )


# Load the model once when the service is imported
model = YOLO(str(MODEL_PATH))


def detect_objects(image):
    """
    Detect objects in an OpenCV image.

    Returns object names, confidence scores,
    bounding boxes and relative positions.
    """

    start_time = perf_counter()

    results = model.predict(
        source=image,
        imgsz=416,
        conf=0.35,
        device="cpu",
        verbose=False
    )

    detections = []

    height, width = image.shape[:2]

    for result in results:
        for box in result.boxes:

            class_id = int(box.cls[0].item())
            confidence = float(box.conf[0].item())

            x1, y1, x2, y2 = box.xyxy[0].tolist()

            center_x = (x1 + x2) / 2

            # Divide camera view into three regions
            if center_x < width / 3:
                position = "left"
            elif center_x < 2 * width / 3:
                position = "center"
            else:
                position = "right"

            detections.append({
                "object": model.names[class_id],
                "confidence": round(confidence, 3),
                "position": position,
                "bounding_box": {
                    "x1": round(x1),
                    "y1": round(y1),
                    "x2": round(x2),
                    "y2": round(y2)
                }
            })

    inference_time = (perf_counter() - start_time) * 1000

    return {
        "total_objects": len(detections),
        "detections": detections,
        "inference_time_ms": round(inference_time, 2)
    }
