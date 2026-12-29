# Side-by-side route replay

The final pair run used the prepared live3 site, the native host from this package and a temporary synthetic two-agent drive. No running Web server or private journal was used. Run the following from this folder with the matching viewer and browser tools.

```sh
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
PLAYWRIGHT_CORE=/absolute/path/to/playwright-core \
node routes-pair.cjs /absolute/path/to/prepared/site
```

Chrome opened the real comparison page. The test entered the shared route picker in both embedded maps. Both clients refreshed their selected tracks after a new arrival, then passed the paired pause and live controls. Each reported four waypoint appearances across two tracks. Returning to the drive restored journal revision 16 in both maps. The test fails on uncaught browser errors.


The earlier observer expected a standard board graph during the route overlay. The tested viewer uses the shared route total as a fallback. A stale observer or meter can fail this check even with a matching host.
