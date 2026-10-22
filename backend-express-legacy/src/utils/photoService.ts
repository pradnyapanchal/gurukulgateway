import { Photo } from '../models/Photo'
import { School } from '../models/School'
import { AppError } from './AppError'
import { deleteImage, uploadImage } from './imagekit'

export type PhotoRole = 'logo' | 'cover' | 'gallery'
const MAX_GALLERY = 12

/** Uploads to ImageKit and records the photo. Owner uploads start "pending"; admin uploads are approved and applied at once. */
export async function addPhoto(schoolId: number, ownerId: unknown, b: { role: PhotoRole; fileName: string; data: string; caption?: string | undefined; category?: string | undefined }, auto: boolean) {
  if (b.role === 'gallery' && (await Photo.countDocuments({ schoolId, role: 'gallery', status: { $ne: 'rejected' } })) >= MAX_GALLERY) throw new AppError(409, `A school can have up to ${MAX_GALLERY} gallery photos`)
  if (b.role !== 'gallery') for (const old of await Photo.find({ schoolId, role: b.role, status: 'pending' })) { await deleteImage(old.fileId); await old.deleteOne() } // a newer pending logo/cover replaces the older pending one
  const { fileId, url } = await uploadImage(b.data, b.fileName, `/gurukul/schools/${schoolId}`)
  const photo = await Photo.create({ schoolId, url, fileId, role: b.role, ownerId: ownerId ?? undefined, caption: b.caption ?? '', category: b.category ?? (b.role === 'cover' ? 'Cover' : 'Other'), isCover: b.role === 'cover', status: auto ? 'approved' : 'pending' })
  if (auto) await applyApproved(photo.id)
  return photo
}

/** Makes an approved photo visible on the public profile: cover -> school.image, logo -> school.logo, gallery -> school.gallery. */
export async function applyApproved(photoId: number) {
  const photo = await Photo.findOne({ id: photoId }); if (!photo) return
  const school = await School.findOne({ id: photo.schoolId }); if (!school) return
  if (photo.role === 'cover') { await retireOld(photo.schoolId, 'cover', photo.id); school.image = photo.url }
  else if (photo.role === 'logo') { await retireOld(photo.schoolId, 'logo', photo.id); school.logo = photo.url }
  else if (!school.gallery.includes(photo.url)) school.gallery.push(photo.url)
  await school.save()
}
async function retireOld(schoolId: number, role: PhotoRole, keepId: number) {
  for (const old of await Photo.find({ schoolId, role, id: { $ne: keepId }, status: 'approved' })) { await deleteImage(old.fileId); await old.deleteOne() }
}

/** Deletes the record, the ImageKit file and any public reference to it. */
export async function removePhoto(photo: InstanceType<typeof Photo>) {
  const school = await School.findOne({ id: photo.schoolId })
  if (school) {
    if (school.image === photo.url) school.image = undefined as never
    if (school.logo === photo.url) school.logo = undefined as never
    school.gallery = school.gallery.filter((u) => u !== photo.url)
    await school.save()
  }
  await deleteImage(photo.fileId); await photo.deleteOne()
}
