import { Router } from 'express'
import { createSchool, deleteSchool, getSchool, listSchools, updateSchool } from '../controllers/school.controller'
import { schoolProfile } from '../controllers/related.controller'
import { requireAdmin } from '../middleware/auth'
import { validateBody } from '../middleware/validate'
import { createSchoolSchema, updateSchoolSchema } from '../validators/school.validator'

const router = Router()

router.get('/', listSchools)
router.post('/', ...requireAdmin, validateBody(createSchoolSchema), createSchool)
router.get('/:idOrSlug/profile', schoolProfile)
router.get('/:idOrSlug', getSchool)
router.patch('/:idOrSlug', ...requireAdmin, validateBody(updateSchoolSchema), updateSchool)
router.put('/:idOrSlug', ...requireAdmin, validateBody(updateSchoolSchema), updateSchool) // same behaviour as PATCH, for clients that prefer PUT
router.delete('/:idOrSlug', ...requireAdmin, deleteSchool)

export default router
