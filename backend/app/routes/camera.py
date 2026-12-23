
from fastapi import APIRouter, UploadFile, File, HTTPException

import cv2
import numpy as np

from app.services.object_detection import detect_objects


router = APIRouter(
    prefix="/api/camera",
    tags=["Camera"]
)


@router.post("/frame")
async def receive_frame(file: UploadFile = File(...)):

    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(
            status_code=400,
            detail="Please upload a valid image."
        )

    image_bytes = await file.read()

    if not image_bytes:
        raise HTTPException(
            status_code=400,
            detail="Uploaded image is empty."
        )

    image_array = np.frombuffer(image_bytes, np.uint8)
    image = cv2.imdecode(image_array, cv2.IMREAD_COLOR)

    if image is None:
        raise HTTPException(
            status_code=400,
            detail="Could not process the uploaded image."
        )

    height, width, channels = image.shape

    try:
        detection_results = detect_objects(image)

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Object detection failed: {str(error)}"
        )

    return {
        "status": "success",
        "message": "Frame processed successfully!",
        "image": {
            "width": width,
            "height": height,
            "channels": channels
        },
        "object_detection": detection_results
    }
