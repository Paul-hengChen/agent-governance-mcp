# e520-readme: no expected red.
# T-E520-01 only deletes README-wording assertions (R13, R17, R18) from four test files and renames the
# titles that named the README; it adds no new test (R19). Every test stays green before and after
# sr-engineer's README / docs/install.md / research changes (T-E520-02..04).
# T-E520-05 (Amendment 1): no expected red and no test change. The deleted README sentence and roles-table
# row are asserted by no test in test/; test/e457-doc-numbers.test.mjs reads README.md only for step and
# gate counts, and neither deleted line carries one.
