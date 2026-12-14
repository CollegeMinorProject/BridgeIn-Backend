import { Router } from 'express';
import { createJob, getJobs, updateJobStatus, deleteJob } from '../controllers/Post/job.controller';
import { isLoggedInMiddleWare } from '../middleware/isLoggedIn'; 
<<<<<<< HEAD

=======
// IMPORT MULTER MIDDLEWARE (Adjust the path according to your project structure)
import { upload } from '../middleware/multer.middleware';
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39

const router = Router();

// Apply the auth middleware to all job routes since they require req.user
router.use(isLoggedInMiddleWare); 

router.route('/')
<<<<<<< HEAD
  .post(createJob)     // POST /api/jobs
=======
  // Point 7: Add multer middleware to handle single image upload
  .post(upload.single('image'), createJob)     // POST /api/jobs
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
  .get(getJobs);                               // GET /api/jobs

router.route('/:jobId')
  .patch(updateJobStatus) // PATCH /api/jobs/:jobId
  .delete(deleteJob);     // DELETE /api/jobs/:jobId

export default router;