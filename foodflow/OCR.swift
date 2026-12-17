import Foundation
import Vision
let data = FileHandle.standardInput.readDataToEndOfFile()
let request = VNRecognizeTextRequest()
request.recognitionLevel = .accurate
request.recognitionLanguages = ["zh-Hans","en-US"]
request.usesLanguageCorrection = true
do {
 try VNImageRequestHandler(data:data).perform([request])
 for item in request.results ?? [] {
  if let s=item.topCandidates(1).first { print(s.string) }
 }
} catch { exit(1) }
