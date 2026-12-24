// extrait toutes les images d'une vidéo, à 30 par seconde : images video.mp4 dossier
import AVFoundation
import AppKit
let a=CommandLine.arguments, asset=AVURLAsset(url:URL(fileURLWithPath:a[1])), d=CMTimeGetSeconds(asset.duration)
try! FileManager.default.createDirectory(atPath:a[2],withIntermediateDirectories:true)
let g=AVAssetImageGenerator(asset:asset); g.requestedTimeToleranceBefore=CMTime(value:1,timescale:60); g.requestedTimeToleranceAfter=CMTime(value:1,timescale:60)
var n=0
while Double(n)/30<d-0.02 { autoreleasepool { if let c=try? g.copyCGImage(at:CMTime(value:CMTimeValue(n),timescale:30),actualTime:nil) {
 try! NSBitmapImageRep(cgImage:c).representation(using:.jpeg,properties:[.compressionFactor:0.93])!.write(to:URL(fileURLWithPath:String(format:"%@/%04d.jpg",a[2],n))) } }; n+=1 }
print(a[1],n)
