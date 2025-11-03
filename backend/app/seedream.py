"""
Legacy Seedream client shim retained for backwards compatibility.

The content generator starter no longer depends on external Seedream APIs,
so this module intentionally provides no runtime behaviour. Keep the file in
place to avoid import errors when upgrading existing projects; new code should
prefer the mock generation pipeline implemented in ``services.py``.
"""
