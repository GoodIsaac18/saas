import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

function getR2Client() {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error("Missing R2 environment variables");
  }

  return new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId,
      secretAccessKey
    }
  });
}

export async function uploadFileToR2(params: {
  file: File;
  folder: string;
  filename: string;
}) {
  const bucket = process.env.R2_BUCKET_NAME;
  const publicBaseUrl = process.env.R2_PUBLIC_BASE_URL;

  if (!bucket || !publicBaseUrl) {
    throw new Error("Missing R2 bucket or public URL variables");
  }

  const client = getR2Client();
  const bytes = Buffer.from(await params.file.arrayBuffer());
  const safeFilename = params.filename.replace(/[^a-zA-Z0-9._-]/g, "-");
  const key = `${params.folder}/${crypto.randomUUID()}-${safeFilename}`;

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: bytes,
      ContentType: params.file.type || "application/octet-stream"
    })
  );

  return {
    key,
    url: `${publicBaseUrl.replace(/\/$/, "")}/${key}`
  };
}