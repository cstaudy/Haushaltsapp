'use strict';

const { S3Client, GetObjectCommand, PutObjectCommand } = require('@aws-sdk/client-s3');

function missingObject(error) {
  return error?.$metadata?.httpStatusCode === 404 || ['NotFound', 'NoSuchKey', 'NoSuchBucket'].includes(error?.name);
}

function createS3ObjectStore(env = process.env) {
  if (env.CLOUD_STORAGE_EXPERIMENTAL !== '1' || env.NODE_ENV === 'production') throw Object.assign(new Error('Object storage is disabled'), { status: 503 });
  if (!env.AWS_ENDPOINT_URL_S3 || !env.AWS_ACCESS_KEY_ID || !env.AWS_SECRET_ACCESS_KEY) throw Object.assign(new Error('Object storage credentials are not configured'), { status: 503 });
  const client = new S3Client({
    region: env.AWS_REGION,
    endpoint: env.AWS_ENDPOINT_URL_S3,
    forcePathStyle: true,
    credentials: { accessKeyId: env.AWS_ACCESS_KEY_ID, secretAccessKey: env.AWS_SECRET_ACCESS_KEY },
  });
  return Object.freeze({
    async putIfAbsent(bucket, key, value) {
      const bytes = Buffer.from(value);
      try {
        const old = await this.read(bucket, key);
        return { created: false, same: old.equals(bytes) };
      } catch (error) {
        if (!missingObject(error)) throw error;
      }
      try {
        await client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: bytes, IfNoneMatch: '*' }));
        return { created: true, same: false };
      } catch (error) {
        if (error?.$metadata?.httpStatusCode !== 412 && error?.name !== 'PreconditionFailed') throw error;
        const old = await this.read(bucket, key);
        return { created: false, same: old.equals(bytes) };
      }
    },
    async read(bucket, key) {
      const response = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
      return Buffer.from(await response.Body.transformToByteArray());
    },
  });
}

module.exports = Object.freeze({ createS3ObjectStore });
