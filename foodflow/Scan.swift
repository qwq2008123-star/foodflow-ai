import Foundation
import Vision

let bytes = FileHandle.standardInput.readDataToEndOfFile()
let handler = VNImageRequestHandler(data: bytes)
let faces = VNDetectFaceRectanglesRequest()
let text = VNRecognizeTextRequest()
text.recognitionLanguages = ["zh-Hans", "en-US"]
text.recognitionLevel = .accurate
text.usesLanguageCorrection = true
do {
    try handler.perform([faces])
    if !(faces.results ?? []).isEmpty {
        print("FACE")
        exit(0)
    }
    try handler.perform([text])
    // Match tokens by baseline before reading columns from left to right.
    var lines: [[VNRecognizedTextObservation]] = []
    for item in (text.results ?? []).sorted(by: { $0.boundingBox.midY > $1.boundingBox.midY }) {
        if let first = lines.last?.first,
           abs(first.boundingBox.midY - item.boundingBox.midY) < max(first.boundingBox.height,item.boundingBox.height)*0.55 {
            lines[lines.count-1].append(item)
        } else { lines.append([item]) }
    }
    for line in lines {
        print(line.sorted { $0.boundingBox.minX < $1.boundingBox.minX }
            .compactMap { $0.topCandidates(1).first?.string }.joined(separator:" "))
    }
} catch { exit(1) }
