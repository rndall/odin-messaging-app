import { BUCKETS } from "../constants/supabase.ts"
import { supabase } from "../lib/supabase.ts"

type UploadArgs = Parameters<ReturnType<typeof supabase.storage.from>["upload"]>

type UploadFileParams = {
  bucket: keyof typeof BUCKETS
  path: UploadArgs[0]
  file: UploadArgs[1]
  options?: UploadArgs[2]
}

export const uploadFile = async ({
  bucket,
  path,
  file,
  options,
}: UploadFileParams) => {
  const { data, error } = await supabase.storage
    .from(BUCKETS[bucket])
    .upload(path, file, options)

  if (error) {
    throw error
  }

  return data
}
