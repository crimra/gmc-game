// assemble des images numérotées et un son en mp4 : coder dossier son.wav sortie.mp4
import AVFoundation
import AppKit
let a=CommandLine.arguments, out=URL(fileURLWithPath:a[3]), tmp=URL(fileURLWithPath:a[3]+".muet.mp4")
for u in [out,tmp] { try? FileManager.default.removeItem(at:u) }
let f=try! FileManager.default.contentsOfDirectory(atPath:a[1]).filter{$0.hasSuffix(".jpg")}.sorted(), W=1080,H=1920
let w=try! AVAssetWriter(outputURL:tmp,fileType:.mp4)
let i=AVAssetWriterInput(mediaType:.video,outputSettings:[AVVideoCodecKey:AVVideoCodecType.h264,AVVideoWidthKey:W,AVVideoHeightKey:H,
 AVVideoColorPropertiesKey:[AVVideoColorPrimariesKey:AVVideoColorPrimaries_ITU_R_709_2,AVVideoTransferFunctionKey:AVVideoTransferFunction_ITU_R_709_2,AVVideoYCbCrMatrixKey:AVVideoYCbCrMatrix_ITU_R_709_2],
 AVVideoCompressionPropertiesKey:[AVVideoAverageBitRateKey:9_000_000,AVVideoProfileLevelKey:AVVideoProfileLevelH264HighAutoLevel,AVVideoMaxKeyFrameIntervalKey:60]])
let p=AVAssetWriterInputPixelBufferAdaptor(assetWriterInput:i,sourcePixelBufferAttributes:[kCVPixelBufferPixelFormatTypeKey as String:kCVPixelFormatType_32BGRA,kCVPixelBufferWidthKey as String:W,kCVPixelBufferHeightKey as String:H])
w.add(i); w.startWriting(); w.startSession(atSourceTime:.zero)
let cs=CGColorSpace(name:CGColorSpace.sRGB)!
for (n,x) in f.enumerated() { autoreleasepool {
 while !i.isReadyForMoreMediaData { usleep(2000) }
 var b:CVPixelBuffer?; CVPixelBufferPoolCreatePixelBuffer(nil,p.pixelBufferPool!,&b); CVPixelBufferLockBaseAddress(b!,[])
 let c=CGContext(data:CVPixelBufferGetBaseAddress(b!),width:W,height:H,bitsPerComponent:8,bytesPerRow:CVPixelBufferGetBytesPerRow(b!),space:cs,bitmapInfo:CGImageAlphaInfo.premultipliedFirst.rawValue|CGBitmapInfo.byteOrder32Little.rawValue)!
 let s=CGImageSourceCreateWithURL(URL(fileURLWithPath:a[1]+"/"+x) as CFURL,nil)!; c.draw(CGImageSourceCreateImageAtIndex(s,0,nil)!,in:CGRect(x:0,y:0,width:W,height:H))
 CVPixelBufferUnlockBaseAddress(b!,[]); p.append(b!,withPresentationTime:CMTime(value:CMTimeValue(n),timescale:30)) } }
i.markAsFinished(); let q=DispatchSemaphore(value:0); w.finishWriting{q.signal()}; q.wait()
let m=AVMutableComposition(), v=AVURLAsset(url:tmp), s=AVURLAsset(url:URL(fileURLWithPath:a[2])), r=CMTimeRange(start:.zero,duration:v.duration)
try! m.addMutableTrack(withMediaType:.video,preferredTrackID:1)!.insertTimeRange(r,of:v.tracks(withMediaType:.video)[0],at:.zero)
try! m.addMutableTrack(withMediaType:.audio,preferredTrackID:2)!.insertTimeRange(r,of:s.tracks(withMediaType:.audio)[0],at:.zero)
// son en AAC puis réunion sans recoder l'image
let t2=URL(fileURLWithPath:a[3]+".m4a"); try? FileManager.default.removeItem(at:t2)
let e1=AVAssetExportSession(asset:s,presetName:AVAssetExportPresetAppleM4A)!; e1.outputURL=t2; e1.outputFileType = .m4a; e1.exportAsynchronously{q.signal()}; q.wait()
let m2=AVMutableComposition(), s2=AVURLAsset(url:t2)
try! m2.addMutableTrack(withMediaType:.video,preferredTrackID:1)!.insertTimeRange(r,of:v.tracks(withMediaType:.video)[0],at:.zero)
try! m2.addMutableTrack(withMediaType:.audio,preferredTrackID:2)!.insertTimeRange(CMTimeRange(start:.zero,duration:min(r.duration,s2.duration)),of:s2.tracks(withMediaType:.audio)[0],at:.zero)
let e=AVAssetExportSession(asset:m2,presetName:AVAssetExportPresetPassthrough)!; e.outputURL=out; e.outputFileType = .mp4; e.shouldOptimizeForNetworkUse=true; e.exportAsynchronously{q.signal()}; q.wait()
print(e.status == .completed ? "ok":"échec \(String(describing:e.error))",f.count); try? FileManager.default.removeItem(at:tmp); try? FileManager.default.removeItem(at:t2)
