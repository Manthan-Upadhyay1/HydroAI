// Save a Blob as a file. In the hosted artifact the platform's `downloads` capability is used (it asks the viewer);
// everywhere else (local file, static hosting) a temporary download link does the job.
export async function saveBlob(blob, name) {
  try {
    const dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null;
    if (dl) { await dl.save({ filename: name, data: blob }); return true; }
  } catch (e) {
    if (e && e.code === 'declined') return false; // the viewer said no
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return true;
}
