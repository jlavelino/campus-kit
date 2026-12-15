package com.campuskit.mlkitsegmentation

import android.graphics.Bitmap
import android.graphics.Color
import android.net.Uri
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.segmentation.subject.SubjectSegmentation
import com.google.mlkit.vision.segmentation.subject.SubjectSegmenterOptions
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.io.FileOutputStream

class MlkitSegmentationModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("MlkitSegmentation")

    AsyncFunction("segmentForegroundAsync") { imageUri: String, promise: Promise ->
      val context = appContext.reactContext
      if (context == null) {
        promise.reject("E_NO_CONTEXT", "React context is unavailable.", null)
        return@AsyncFunction
      }

      val inputImage = try {
        InputImage.fromFilePath(context, Uri.parse(imageUri))
      } catch (e: Exception) {
        promise.reject("E_INVALID_IMAGE", "Could not read image at $imageUri", e)
        return@AsyncFunction
      }

      val options = SubjectSegmenterOptions.Builder()
        .enableForegroundConfidenceMask()
        .build()

      val segmenter = SubjectSegmentation.getClient(options)

      segmenter.process(inputImage)
        .addOnSuccessListener { result ->
          val maskBuffer = result.foregroundConfidenceMask
          if (maskBuffer == null) {
            segmenter.close()
            promise.reject("E_NO_MASK", "ML Kit did not return a foreground mask.", null)
            return@addOnSuccessListener
          }

          val width = inputImage.width
          val height = inputImage.height
          val pixelCount = width * height
          val pixels = IntArray(pixelCount)

          maskBuffer.rewind()
          for (i in 0 until pixelCount) {
            val confidence = maskBuffer.get()
            val alpha = (confidence * 255f).toInt().coerceIn(0, 255)
            pixels[i] = Color.argb(alpha, 255, 255, 255)
          }

          val maskBitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
          maskBitmap.setPixels(pixels, 0, width, 0, 0, width, height)

          try {
            val outputFile = File(
              context.cacheDir,
              "campuskit-mask-${System.currentTimeMillis()}.png"
            )
            FileOutputStream(outputFile).use { stream ->
              maskBitmap.compress(Bitmap.CompressFormat.PNG, 100, stream)
            }

            promise.resolve(
              mapOf(
                "maskUri" to Uri.fromFile(outputFile).toString(),
                "width" to width,
                "height" to height
              )
            )
          } catch (e: Exception) {
            promise.reject("E_MASK_WRITE", "Failed to write alpha mask PNG.", e)
          } finally {
            maskBitmap.recycle()
            segmenter.close()
          }
        }
        .addOnFailureListener { error ->
          segmenter.close()
          promise.reject(
            "E_SEGMENTATION_FAILED",
            error.localizedMessage ?: "Offline subject segmentation failed.",
            error
          )
        }
    }
  }
}
