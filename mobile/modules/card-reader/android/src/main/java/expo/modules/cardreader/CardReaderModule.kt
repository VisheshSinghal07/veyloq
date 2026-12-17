package expo.modules.cardreader

import android.net.Uri
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// Reads the writing on a picture, on the phone itself (Google ML Kit, Latin letters).
class CardReaderModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("CardReader")

    AsyncFunction("read") { uri: String, promise: Promise ->
      val context = requireNotNull(appContext.reactContext)
      val image = InputImage.fromFilePath(context, Uri.parse(uri))
      TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
        .process(image)
        .addOnSuccessListener { found ->
          promise.resolve(found.textBlocks.flatMap { it.lines }.map { line ->
            mapOf("text" to line.text, "size" to (line.boundingBox?.height() ?: 0))
          })
        }
        .addOnFailureListener { promise.reject("ERR_CARD_READER", "The picture could not be read.", it) }
    }
  }
}
