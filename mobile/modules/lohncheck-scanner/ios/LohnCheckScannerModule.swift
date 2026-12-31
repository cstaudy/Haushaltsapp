import ExpoModulesCore
import Foundation
import PDFKit
import Vision
import ImageIO
import UniformTypeIdentifiers
import CoreGraphics

// No networking, no file writes, no analytics. Only user-selected local file URLs.

public final class LohnCheckScannerModule: Module {
  public func definition() -> ModuleDefinition {
    Name("LohnCheckScanner")
    AsyncFunction("extractPage") { (uri: String, kind: String, expectedSize: Int, requestedPage: Int) -> [String: Any] in
      try autoreleasepool { try Self.extract(uri: uri, kind: kind, expectedSize: expectedSize, requestedPage: requestedPage) }
    }
  }

  private static func extract(uri: String, kind: String, expectedSize: Int, requestedPage: Int) throws -> [String: Any] {
    guard uri.utf8.count <= 4096, let url = URL(string: uri), url.isFileURL,
          url.host == nil || url.host == "" || url.host == "localhost",
          url.query == nil, url.fragment == nil,
          ["pdf", "image"].contains(kind) else { throw ScanFailure.invalid }
    let scoped = url.startAccessingSecurityScopedResource()
    defer { if scoped { url.stopAccessingSecurityScopedResource() } }
    let info = try url.resourceValues(forKeys: [.isRegularFileKey, .fileSizeKey])
    let limit = 8_000_000
    guard info.isRegularFile == true, let size = info.fileSize, size > 0, size <= limit, size == expectedSize else { throw ScanFailure.tooLarge }
    let handle = try FileHandle(forReadingFrom: url)
    defer { try? handle.close() }
    var data = Data()
    while data.count <= limit {
      let chunk = try handle.read(upToCount: min(65_536, limit + 1 - data.count)) ?? Data()
      if chunk.isEmpty { break }
      data.append(chunk)
    }
    guard data.count == size, data.count <= limit else { throw ScanFailure.tooLarge }
    let text: String
    let method: String
    var pageNumber = 1
    var pageCount = 1
    if kind == "pdf" {
      guard data.starts(with: Data("%PDF-".utf8)), let pdf = PDFDocument(data: data),
            !pdf.isEncrypted, !pdf.isLocked else { throw ScanFailure.unsupported }
      pageCount = pdf.pageCount
      let index = try ScanPolicy.pageIndex(count: pageCount, requested: requestedPage)
      pageNumber = index + 1
      guard let page = pdf.page(at: index) else { throw ScanFailure.invalid }
      let layer = page.string ?? ""
      if !layer.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
        text = layer
        method = "pdf-text"
      } else {
        // Scan-only page: bounded rendering, never write a page image to disk.
        guard let pdfPage = page.pageRef else { throw ScanFailure.invalid }
        let bounds = pdfPage.getBoxRect(.cropBox)
        let rotation = ((pdfPage.rotationAngle % 360) + 360) % 360
        guard [0, 90, 180, 270].contains(rotation) else { throw ScanFailure.invalid }
        let swap = rotation == 90 || rotation == 270
        let size = try ScanPolicy.thumbnailSize(width: swap ? bounds.height : bounds.width,
                                                height: swap ? bounds.width : bounds.height)
        let w = Int(size.width), h = Int(size.height)
        guard let context = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8,
                                      bytesPerRow: w * 4, space: CGColorSpaceCreateDeviceRGB(),
                                      bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { throw ScanFailure.invalid }
        let target = CGRect(origin: .zero, size: size)
        context.setFillColor(red: 1, green: 1, blue: 1, alpha: 1)
        context.fill(target)
        context.concatenate(pdfPage.getDrawingTransform(.cropBox, rect: target, rotate: 0, preserveAspectRatio: true))
        context.clip(to: bounds)
        context.drawPDFPage(pdfPage)
        guard let image = context.makeImage() else { throw ScanFailure.invalid }
        text = try recognize(image)
        method = "pdf-ocr"
      }
    } else {
      guard requestedPage == 0 else { throw ScanFailure.invalid }
      guard let source = CGImageSourceCreateWithData(data as CFData, nil),
            CGImageSourceGetCount(source) == 1,
            let type = CGImageSourceGetType(source),
            [UTType.jpeg.identifier, UTType.png.identifier, UTType.heic.identifier].contains(type as String),
            let props = CGImageSourceCopyPropertiesAtIndex(source, 0, nil) as? [CFString: Any],
            let w = props[kCGImagePropertyPixelWidth] as? NSNumber,
            let h = props[kCGImagePropertyPixelHeight] as? NSNumber,
            w.doubleValue > 0, h.doubleValue > 0,
            w.doubleValue * h.doubleValue <= 40_000_000 else { throw ScanFailure.unsupported }
      let options: [CFString: Any] = [kCGImageSourceCreateThumbnailFromImageAlways: true,
                                     kCGImageSourceCreateThumbnailWithTransform: true,
                                     kCGImageSourceThumbnailMaxPixelSize: 3000,
                                     kCGImageSourceShouldCacheImmediately: true]
      guard let image = CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary) else { throw ScanFailure.invalid }
      text = try recognize(image)
      method = "image-ocr"
    }
    guard !text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty,
          text.utf16.count <= 200_000 else { throw ScanFailure.empty }
    return ["text": text, "method": method, "page": pageNumber, "pageCount": pageCount]
  }

  private static func recognize(_ image: CGImage) throws -> String {
    let request = VNRecognizeTextRequest()
    request.recognitionLevel = .accurate
    request.recognitionLanguages = ["de-DE", "en-US"]
    request.usesLanguageCorrection = false // avoid correcting monetary amounts
    try VNImageRequestHandler(cgImage: image, options: [:]).perform([request])
    // Do not guess missing columns or concatenate independent amount candidates.
    return (request.results ?? []).compactMap { $0.topCandidates(1).first?.string }.joined(separator: "\n")
  }
}
