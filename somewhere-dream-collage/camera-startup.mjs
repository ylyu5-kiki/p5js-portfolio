const stopTracks = stream => stream.getTracks().forEach(track => track.stop());

// Called inside a native Start/camera click: ask for the camera before any model load.
// A permission result arriving after cancellation never leaves a camera running.
export async function startHandCamera({ requestStream, attachStream, prepareTracker, isCurrent }) {
  const stream = await requestStream();
  try {
    if (!isCurrent()) { stopTracks(stream); return null; }
    await attachStream(stream);
    if (!isCurrent()) { stopTracks(stream); return null; }
    await prepareTracker();
    if (!isCurrent()) { stopTracks(stream); return null; }
    return stream;
  } catch (error) { stopTracks(stream); throw error; }
}
