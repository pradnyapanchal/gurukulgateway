from django.test.runner import DiscoverRunner


class ExistingDbTestRunner(DiscoverRunner):
    """Run TestCase tests inside rolled-back transactions on the existing DB without requiring CREATEDB."""

    def setup_databases(self, **kwargs):
        return []

    def teardown_databases(self, old_config, **kwargs):
        return
