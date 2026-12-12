"""Fetch one reviewed public GHCR layer into the coordinator's private pipe."""
import hashlib
import json
import re
import sys
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, ProxyHandler, Request, build_opener

ORIGIN = "https://ghcr.io"
REPOSITORY = "/v2/gitleaks/gitleaks/"
MANIFEST = "b109bc5f8f76a38196a3e413704fc5b9e3c32360bce4e4b603bd6f45b3721dbb"
LAYER = "61fdfd7c017596d0815635bb8ae7dff0221723c481f12f265c9a9c91a3fe03ad"


class RegistryRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        target = urlsplit(newurl)
        if (not req.full_url.startswith(ORIGIN + REPOSITORY + "blobs/sha256:") or
                target.scheme != "https" or target.netloc != "pkg-containers.githubusercontent.com" or
                target.fragment or code not in (302, 307)):
            raise ValueError("redirect")
        # The signed CDN request carries no registry or host credentials.
        return Request(newurl, headers={"Accept-Encoding": "identity"})


def acquire():
    client = build_opener(ProxyHandler({}), RegistryRedirect())

    def get(url, limit, headers):
        with client.open(Request(url, headers=headers), timeout=10) as response:
            data = response.read(limit + 1)
            if len(data) > limit or response.headers.get("Content-Encoding", "identity") != "identity":
                raise ValueError("limit")
            return data

    token = json.loads(get(ORIGIN + "/token?service=ghcr.io&scope=repository:gitleaks/gitleaks:pull",
                           8192, {}))["token"]
    if not isinstance(token, str) or not re.fullmatch(r"[A-Za-z0-9._=+/-]{1,8192}", token):
        raise ValueError("token")
    headers = {"Authorization": "Bearer " + token, "Accept": "application/vnd.oci.image.manifest.v1+json"}

    def pinned(path, digest, size):
        data = get(ORIGIN + REPOSITORY + path + "/sha256:" + digest, size, headers)
        if len(data) != size or hashlib.sha256(data).hexdigest() != digest:
            raise ValueError("identity")
        return data

    manifest = json.loads(pinned("manifests", MANIFEST, 1054))
    layer = manifest["layers"][2]
    if layer != {"digest": "sha256:" + LAYER, "size": 12696540,
                 "mediaType": "application/vnd.oci.image.layer.v1.tar+gzip"}:
        raise ValueError("layer")
    sys.stdout.buffer.write(pinned("blobs", LAYER, layer["size"]))


if __name__ == "__main__":
    try:
        acquire()
    except Exception:
        sys.exit(1)
