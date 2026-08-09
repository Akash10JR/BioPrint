export const uploadFingerprintImage =
  async (imageUri: string) => {
    try {
      const data = new FormData();

      data.append("file", {
        uri: imageUri,
        type: "image/jpeg",
        name: "fingerprint.jpg",
      } as any);

      data.append(
        "upload_preset",
        "BioPrint"
      );

      data.append(
        "cloud_name",
        "ds7btvviq"
      );

      const response = await fetch(
        "https://api.cloudinary.com/v1_1/ds7btvviq/image/upload",
        {
          method: "POST",
          body: data,
        }
      );

      const result =
        await response.json();

      return result.secure_url;
    } catch (error) {
      console.log(
        "Cloudinary Upload Failed:",
        error
      );

      return "";
    }
  };