// Fotogramas de un vídeo sin ffmpeg: swift fotogramas.swift <vídeo> <carpeta> <segundos entre fotogramas>
import AVFoundation
import AppKit
let url = URL(fileURLWithPath: CommandLine.arguments[1])
let out = CommandLine.arguments[2]
let step = Double(CommandLine.arguments[3])!
let asset = AVURLAsset(url: url)
let dur = CMTimeGetSeconds(asset.duration)
print("dur", dur)
let gen = AVAssetImageGenerator(asset: asset)
gen.appliesPreferredTrackTransform = true
gen.maximumSize = CGSize(width: 400, height: 900)
gen.requestedTimeToleranceBefore = .zero; gen.requestedTimeToleranceAfter = .zero
var t = 0.0; var i = 0
while t < dur {
  if let cg = try? gen.copyCGImage(at: CMTime(seconds: t, preferredTimescale: 600), actualTime: nil) {
    let rep = NSBitmapImageRep(cgImage: cg)
    let d = rep.representation(using: .jpeg, properties: [.compressionFactor: 0.6])!
    try! d.write(to: URL(fileURLWithPath: String(format: "%@/f%03d_%05.1f.jpg", out, i, t)))
  }
  t += step; i += 1
}
