create policy problem_test_cases_select_public_examples
  on public.problem_test_cases for select
  to authenticated
  using (
    not is_hidden
    and exists (
      select 1
      from public.problems
      where problems.id = problem_test_cases.problem_id
        and problems.is_published
    )
  );
