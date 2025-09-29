import express from "express";
const router = express.Router();
import userController from "../controllers/UserController";
import verifyResetToken from "../middlewares/verifyResetToken";
const {
  handleAddUser,
  getAll,
  deleteUserByPK,
  sendResetPassword,
  enterData,
  resetForgottenPassword,
  updateUser,
} = userController;

router.post("/user", handleAddUser);
router.get("/users", getAll);
router.post("/sendResetPassword", sendResetPassword);
router.put("/:username", updateUser);
router.delete("/:username", deleteUserByPK);

router.use(verifyResetToken);
router.get("/enterData", enterData); 
router.post("/resetForgottenPassword", resetForgottenPassword);
export default router;
