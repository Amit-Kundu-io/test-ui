import { test } from "node:test";
import assert from "node:assert/strict";
import { backendOrigin, apiError, feedInterval } from "../src/core/network.js";
import { guestTheme } from "../src/guest/layouts/theme.js";

test("HTTPS frontend uses a validated backend origin without accidental paths", () => {
  assert.equal(backendOrigin("https://API.example/", "https:"), "https://api.example");
  assert.equal(backendOrigin("http://localhost:8080/", "http:"), "http://localhost:8080");
  for (const url of ["https://api.example/api/v1", "https://u:p@api.example", "https://api.example#x", "javascript:alert(1)", "http://api.example"])
    assert.throws(() => backendOrigin(url, "https:"));
});
test("server validation details are retained without showing HTML error pages", () => {
  const e = apiError(400, {error:"Check fields.", code:"VALIDATION_FAILED", fields:{mobileNumber:"Enter a valid number."}});
  assert.match(e.message, /Mobile Number: Enter a valid number/);
  assert.equal(e.code,"VALIDATION_FAILED");
  assert.equal(e.status,400);
  assert.doesNotMatch(apiError(502, "<html>proxy details</html>").message, /html/);
});
test("healthy live feed stops periodic polling, unauthorized feed does not retry", () => {
  assert.equal(feedInterval(true),false);
  assert.equal(feedInterval(false),30000);
  for (const status of [401,403,404]) assert.equal(feedInterval(false,status),false);
});
test("restaurant theme is individually scoped and accepts only known layout and valid hex", () => {
  const a = guestTheme({themeStyle:"CLASSIC", themeColor:"#FFFFFF"});
  const b = guestTheme({themeStyle:"WARM", themeColor:"#A04627"});
  assert.equal(a.layout,"classic");
  assert.notEqual(a.style["--green"],"#FFFFFF");
  assert.equal(b.layout,"warm");
  assert.notEqual(a.style["--restaurant-brand"],b.style["--restaurant-brand"]);
  assert.equal(guestTheme({themeStyle:"__proto__",themeColor:"url(https://bad.invalid)"}).layout,"modern");
  assert.equal(guestTheme({themeStyle:"__proto__",themeColor:"url(https://bad.invalid)"}).style["--restaurant-brand"],"#155b49");
});
