function isSafeToken(value) {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    value.length <= 100 &&
    !/\s/.test(value)
  );
}

module.exports = {
  isSafeToken,
};