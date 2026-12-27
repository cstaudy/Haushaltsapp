import Foundation

// Pure policy, shared by the iOS module and the standalone Swift tests.
enum ScanFailure: Error { case invalid, tooLarge, unsupported, empty }
enum ScanPolicy {
  static let maxPages = 10
  static let maxPixels = 9_000_000
  static let maxSide: CGFloat = 3000
  static func pageIndex(count: Int, requested: Int) throws -> Int {
    guard (1...maxPages).contains(count), (0...maxPages).contains(requested) else { throw ScanFailure.unsupported }
    if requested == 0 {
      guard count == 1 else { throw ScanFailure.unsupported }
      return 0
    }
    guard requested <= count else { throw ScanFailure.invalid }
    return requested - 1
  }
  static func thumbnailSize(width: CGFloat, height: CGFloat) throws -> CGSize {
    guard width.isFinite, height.isFinite, width > 0, height > 0,
          width <= 20_000, height <= 20_000 else { throw ScanFailure.invalid }
    let scale = maxSide / max(width, height)
    let w = floor(width * scale), h = floor(height * scale)
    guard w >= 1, h >= 1, w <= maxSide, h <= maxSide, w*h <= CGFloat(maxPixels) else { throw ScanFailure.invalid }
    return CGSize(width: w, height: h)
  }
}
