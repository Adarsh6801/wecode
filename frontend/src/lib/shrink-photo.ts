/** Sharp enough to read handwriting, and well under the 5 MB limit. */
const MAX_SIDE = 2000;

/** Makes a phone photo small enough to upload quickly, as a JPEG. */
export async function shrinkPhoto(photo: Blob): Promise<Blob> {
  const image = await createImageBitmap(photo);
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("Could not read the photo")),
      "image/jpeg",
      0.9,
    ),
  );
}
