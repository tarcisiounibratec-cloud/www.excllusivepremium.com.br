import test from "node:test";
import assert from "node:assert/strict";
import {
  createTrainingEnrollmentRecord,
  validateTrainingInput,
} from "./training";

test("validateTrainingInput rejects invalid student name or phone", () => {
  const errors = validateTrainingInput({
    studentName: "Al",
    phone: "1234",
    modality: "individual",
    focus: "completo",
    experienceLevel: "",
  });

  assert.ok(errors.studentName);
  assert.ok(errors.phone);
  assert.ok(errors.experienceLevel);
});

test("createTrainingEnrollmentRecord builds formatted Seja Excllusivo registration", () => {
  const created = createTrainingEnrollmentRecord(
    {
      studentName: "Pedro Vasconcelos",
      phone: "83988133869",
      modality: "turma",
      focus: "gestao_pos_venda",
      experienceLevel: "Já atuo na área",
    },
    2,
    "2026-12-14T16:00:00.000Z"
  );

  assert.equal(created.protocol, "SEJ-2026-003");
  assert.equal(created.phone, "(83) 98813-3869");
  assert.equal(created.modality, "turma");
  assert.equal(created.focus, "gestao_pos_venda");
  assert.equal(created.status, "Pendente");
});
