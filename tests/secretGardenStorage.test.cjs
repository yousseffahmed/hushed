const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { initializeTestEnvironment, assertFails } = require("@firebase/rules-unit-testing");
const { ref, getBytes, listAll, uploadBytes, deleteObject } = require("firebase/storage");

test("only the two allowed users can fetch the exact garden soundtrack object", async () => {
  const env = await initializeTestEnvironment({
    projectId: "demo-yushef",
    storage: { rules: readFileSync("storage.rules", "utf8") }
  });
  const path = "couples/yushef/secretGarden/audio/be-more.mp3";
  const unshared = "couples/yushef/secretGarden/audio/other.mp3";
  const bytes = new Uint8Array([1, 2, 3]);
  try {
    await env.withSecurityRulesDisabled(async (admin) => {
      const storage = admin.storage();
      for (const object of [path, unshared, path.replace("/yushef/", "/other/")]) {
        await uploadBytes(ref(storage, object), bytes, { contentType: "audio/mpeg" });
      }
    });

    for (const uid of ["xLUPD71OGYfG4NByDz0buh8ZIsy2", "orPQHip5ooOtfSSkyLYhl5hx9Kg1"]) {
      const storage = env.authenticatedContext(uid).storage();
      assert.deepEqual(new Uint8Array(await getBytes(ref(storage, path))), bytes);
      await assertFails(getBytes(ref(storage, unshared)));
      await assertFails(getBytes(ref(storage, path.replace("/yushef/", "/other/"))));
      await assertFails(listAll(ref(storage, "couples/yushef/secretGarden/audio")));
      await assertFails(uploadBytes(ref(storage, path), bytes));
      await assertFails(deleteObject(ref(storage, path)));
    }
    for (const context of [env.unauthenticatedContext(), env.authenticatedContext("uninvited")]) {
      const storage = context.storage();
      await assertFails(getBytes(ref(storage, path)));
      await assertFails(listAll(ref(storage, "couples/yushef/secretGarden/audio")));
    }
  } finally {
    await env.cleanup();
  }
});
